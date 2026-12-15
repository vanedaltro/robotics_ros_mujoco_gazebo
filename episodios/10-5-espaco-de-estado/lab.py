"""Estado de uma junta, Jacobiano de uma ponta 2R e comparação local/global."""
import math
import numpy as np

L1, L2 = .30, .20
I, BETA, G0, DT = .009, .02, .44145, .01
E = 1 - DT * BETA / I
A = np.array([[1., DT * E], [0., E]])
B = np.array([[DT**2 / I], [DT / I]])
C = np.array([[1., 0.]])
D = np.zeros((1, 1))
Q0 = np.radians([30., -60.])


def linear(x, du):
    return A @ x + B[:, 0] * du


def nonlinear(x, du):
    q, w = x
    torque = np.clip(G0 + du, -.60, .60)
    wn = w + DT * (torque - G0 * math.cos(q) - BETA * w) / I
    return np.array([q + DT * wn, wn])


def fk(q):
    a, b = q
    return np.array([L1 * math.cos(a) + L2 * math.cos(a + b),
                     L1 * math.sin(a) + L2 * math.sin(a + b)])


def jac(q):
    x, y = fk(q)
    a, b = q
    return np.array([[-y, -L2 * math.sin(a+b)], [x, L2 * math.cos(a+b)]])


def fixture():
    return [math.degrees(linear(np.array([0., w]), 0.)[0]) for w in (.6, -.6)] + [
        1000 * np.linalg.norm(fk(Q0+dq) - fk(Q0) - jac(Q0) @ dq)
        for dq in (np.array([.01, -.005]), np.array([.6, -.3]))
    ]


def run(x, du, steps=100, feedback=False):
    exact, local = np.array(x), np.array(x)
    samples = [(exact, local)]
    for _ in range(steps):
        # Se ativo, o controlador lê o estado da planta não linear.
        u = -1. * exact[0] - .12 * exact[1] if feedback else du
        exact, local = nonlinear(exact, u), linear(local, u)
        samples.append((exact, local))
    return np.array(samples)


if __name__ == "__main__":
    print(" ".join(f"{v:.9f}" for v in fixture()))
    for n, s in (("perto", .02), ("longe", .6)):
        data = run([s, 0.], 0., 40)
        print(f"{n}: erro angular máximo em 0,4 s = {np.max(np.abs(data[:,0,0]-data[:,1,0])):.9f} rad; "
              f"q final real/linear = {data[-1,0,0]:.9f}/{data[-1,1,0]:.9f} rad")
    print("polos fechados", np.linalg.eigvals(A-B@np.array([[1., .12]])))
    print("posto controlabilidade/observabilidade", np.linalg.matrix_rank(np.column_stack([B,A@B])),
          np.linalg.matrix_rank(np.vstack([C,C@A])))
    for w in (.6,-.6):
        print("q final após 0,4 s, graus:",math.degrees(run([0.,w],0.,40)[-1,0,0]))
