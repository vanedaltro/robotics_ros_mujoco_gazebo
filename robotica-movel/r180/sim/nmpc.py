"""Preditor não linear e otimizador de Gauss–Newton do caderno 13."""

import numpy as np
from .mpc import D, mass, length, b, r, g, period, N, box_qp, W, R


def dynamics(z, torque):
    x, v, phi, w = z.T
    coupling = mass * length * np.cos(phi)
    offset = mass * length * np.sin(phi)
    U = 2 * (torque - b * (v / r - w))
    f1 = U / r + offset * w**2
    f2 = g * offset - U
    det = D[0, 0] * D[1, 1] - coupling**2
    a = (D[1, 1] * f1 - coupling * f2) / det
    alpha = (D[0, 0] * f2 - coupling * f1) / det
    return np.array([v, a, w, alpha]).T


def advance(z, u, h=period):
    k1 = dynamics(z, u)
    k2 = dynamics(z + h * k1 / 2, u)
    k3 = dynamics(z + h * k2 / 2, u)
    k4 = dynamics(z + h * k3, u)
    return z + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6


def rollout(z, u):
    path = []
    for torque in u:
        z = advance(z, torque)
        path.append(z)
    return np.array(path)


def sensitivity(z, u):
    eps = 1e-20
    probes = u[:, None] + 1j * eps * np.eye(N)
    states = np.tile(z, (N, 1))
    rows = []
    for torques in probes:
        states = advance(states, torques)
        rows.append(states.imag.T / eps)
    return np.vstack(rows)


def cost(path, u, refpath):
    error = (path - refpath).ravel()
    return error @ W @ error + R * (u @ u)


def nonlinear(z, future, initial, iterations=3):
    u = initial.copy()
    path = rollout(z, u)
    for _ in range(iterations):
        J = sensitivity(z, u)
        Hn = J.T @ W @ J + R * np.eye(N)
        f = J.T @ W @ ((path - future).ravel() - J @ u)
        candidate = box_qp(Hn, f)
        if max(abs(candidate - u)) < 1e-7:
            break
        old = cost(path, u, future)
        for scale in (1.0, 0.5, 0.25, 0.125):
            trial = u + scale * (candidate - u)
            pred = rollout(z, trial)
            if cost(pred, trial, future) < old:
                u, path = trial, pred
                break
        else:
            break
    return u, path
