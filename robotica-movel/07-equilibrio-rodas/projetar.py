"""Projeto LQR discreto e discretização ZOH (NumPy/SciPy)."""
import numpy as np
from scipy.linalg import expm, solve_discrete_are

DT, G, HEIGHT = 0.01, 9.81, 0.50
Q, R = np.diag([4.0, 1.0, 45.0, 2.0]), np.array([[0.2]])


def projeto():
    # x = [posição, velocidade, inclinação, velocidade angular]
    A = np.array([[0., 1., 0., 0.],
                  [0., 0., 0., 0.],
                  [0., 0., 0., 1.],
                  [0., 0., G/HEIGHT, 0.]])
    B = np.array([[0.], [1.], [0.], [-1/HEIGHT]])
    # exp([A B; 0 0]*dt) inclui a integral de exp(A t) B.
    augmented = np.zeros((5, 5))
    augmented[:4, :4], augmented[:4, 4:] = A, B
    discrete = expm(augmented * DT)
    Ad, Bd = discrete[:4, :4], discrete[:4, 4:]
    P = solve_discrete_are(Ad, Bd, Q, R)
    K = np.linalg.solve(R + Bd.T @ P @ Bd, Bd.T @ P @ Ad)
    residual = Ad.T @ P @ Ad - P - (Ad.T @ P @ Bd) @ K + Q
    assert np.linalg.norm(residual, ord=np.inf) < 1e-8
    assert np.max(np.abs(np.linalg.eigvals(Ad - Bd @ K))) < 1
    W = Bd
    controllability = [W]
    for _ in range(3):
        W = Ad @ W
        controllability.append(W)
    assert np.linalg.matrix_rank(np.column_stack(controllability)) == 4
    return Ad, Bd[:, 0], K[0]


if __name__ == "__main__":
    np.set_printoptions(precision=16)
    for label, value in zip(("Ad", "Bd", "K"), projeto()):
        print(label, value)
