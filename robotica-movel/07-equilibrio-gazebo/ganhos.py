"""Projeto dos ganhos no modelo de torque ideal; requer numpy + scipy."""
import numpy as np
from scipy.linalg import expm, solve_discrete_are
from modelo import PECAS, MASSA_GUIA, MASSA_RODA, RAIO


def projetar():
    dt, g = .001, 9.81
    m = sum(p[1] for p in PECAS) + 2*MASSA_GUIA + 2*MASSA_RODA
    m += 2*(MASSA_RODA*RAIO**2/2)/RAIO**2
    h = sum(mi*z for _, mi, _, z, _, _ in PECAS)
    j = sum(mi*(z*z+(dx*dx+dz*dz)/12)
            for _, mi, _, z, (dx, _, dz), _ in PECAS)
    # M [x'', theta''] = [2*tau/r, H*g*theta - 2*tau].
    minv = np.linalg.inv([[m, h], [h, j]])
    a = np.zeros((4, 4))
    a[0, 1] = a[2, 3] = 1.
    a[[1, 3], 2] = minv @ [0, h*g]
    b = np.zeros((4, 1))
    b[[1, 3], 0] = minv @ [2/RAIO, -2]
    aug = np.zeros((5, 5))
    aug[:4, :4], aug[:4, 4:] = a, b
    zoh = expm(aug*dt)
    ad, bd = zoh[:4, :4], zoh[:4, 4:]
    q, r = np.diag([4, 1, 45, 2]), np.array([[5.]])
    p = solve_discrete_are(ad, bd, q, r)
    klqr = np.linalg.solve(r + bd.T@p@bd, bd.T@p@ad)
    wn, zeta = 6., .9
    kp = (a[3, 2]+wn**2)/-b[3, 0]
    kd = 2*zeta*wn/-b[3, 0]
    return a, b, kp, kd, klqr, np.linalg.eigvals(ad-bd@klqr)


if __name__ == "__main__":
    A, B, kp, kd, K, eigs = projetar()
    print(f"A = {A}\nB = {B.ravel()}\nPD nominal sem escorregamento (primeira rodada): kp={kp:.11f} kd={kd:.11f}\nLQR: K = {K}")
    print(f"Autovalores discretos da malha fechada: {eigs}")
    assert max(abs(eigs)) < 1.
