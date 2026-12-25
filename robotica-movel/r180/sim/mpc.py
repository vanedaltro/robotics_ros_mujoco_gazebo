"""Bancada dos cadernos 12 e 13. Torque comum por roda em N·m."""

from time import perf_counter

import numpy as np
import mujoco as mj
from scipy.linalg import expm, solve_discrete_are
from .sensor_bench import (
    D,
    mass,
    g,
    length,
    radius,
    height,
    ref,
    cfg,
    theta_eq,
    step,
    release,
)
from .kinematics import axle_position, forward_speed, pitch
from .model import build_xml

period = 0.01
N = 12
limit = cfg["wheel_torque_limit_Nm"]
model = mj.MjModel.from_xml_string(build_xml(ref, cfg))
b, r = cfg["wheel_damping_Nm_s_rad"], radius
F = np.array(
    [[0, -2 * b / r**2, 0, 2 * b / r], [0, 2 * b / r, mass * g * length, -2 * b]]
)
acc = np.linalg.solve(D, F)
drive = np.linalg.solve(D, [2 / r, -2])
A = np.array([[0, 1, 0, 0], acc[0], [0, 0, 0, 1], acc[1]])
B = np.array([0, drive[0], 0, drive[1]])
block = np.zeros((5, 5))
block[:4, :4], block[:4, 4] = A, B
E = expm(period * block)
Ad, Bd = E[:4, :4], E[:4, 4:]

Q = np.diag(1 / np.square([0.05, 0.20, np.radians(3), 1.0]))
R = 1 / 0.0125**2
P = solve_discrete_are(Ad, Bd, Q, np.array([[R]]))
K = np.linalg.solve(R + Bd.T @ P @ Bd, Bd.T @ P @ Ad)[0]
W = np.kron(np.eye(N), Q)
W[-4:, -4:] = P


def box_qp(H, f, limit=limit):
    """Minimiza 0.5 u' H u + f' u com |u| <= limit e H positiva definida."""
    u = np.zeros(len(f))
    active = np.zeros(len(f), dtype=bool)
    for _ in range(10 * len(f)):
        grad = H @ u + f
        free = ~active
        direction = np.zeros_like(u)
        direction[free] = np.linalg.solve(H[np.ix_(free, free)], -grad[free])
        if np.max(abs(direction)) < 1e-12:
            violations = np.where(active, np.sign(u) * grad, 0.0)
            if violations.max() < 1e-7:
                return u
            active[violations.argmax()] = False
            continue
        ratios = np.full(len(f), np.inf)
        moves = abs(direction) > 1e-14
        ratios[moves] = (np.sign(direction[moves]) * limit - u[moves]) / direction[
            moves
        ]
        u = np.clip(u + min(1.0, ratios.min()) * direction, -limit, limit)
        if ratios.min() < 1.0:
            active[ratios.argmin()] = True
    raise RuntimeError("QP sem convergência")


def stations(t):
    return 0.10 if 0.5 <= t < 3.0 else 0.0


def targets(t, target=stations):
    paths = np.zeros((N, 4))
    paths[:, 0] = [target(round(t + (i + 1) * period, 8)) for i in range(N)]
    return paths


def measure(data):
    return np.array(
        [
            axle_position(data)[0],
            forward_speed(data, height),
            pitch(data) - theta_eq,
            data.qvel[4],
        ]
    )


def simulate(planner, tilt=0.0, duration=6.0, target=stations, preview=True):
    data = release(model, np.degrees(theta_eq) + tilt)
    initial = np.zeros(N)
    log = {key: [] for key in ("t", "goal", "z", "poses", "plans", "pred", "ms")}
    for k in range(round(duration / period) + 1):
        t = round(k * period, 8)
        z = measure(data)
        if abs(pitch(data)) >= np.radians(cfg["fall_angle_deg"]):
            raise RuntimeError(f"Queda em {t:.3f} s")
        future = targets(t, target)
        if not preview:
            future[:, 0] = target(t)
        start = perf_counter()
        u, pred = planner(z, future, initial)
        elapsed = (perf_counter() - start) * 1000
        if not np.isfinite(u).all() or max(abs(u)) > limit + 1e-10:
            raise ValueError("Torque inválido")
        for key, value in zip(
            log, (t, target(t), z, data.qpos.copy(), u, pred, elapsed)
        ):
            log[key].append(value)
        data.ctrl[:] = u[0]
        initial = np.r_[u[1:], u[-1]]
        mj.mj_step(model, data, nstep=round(period / step))
        mj.mj_forward(model, data)
    return {key: np.array(value) for key, value in log.items()}


def prediction_matrices():
    S = np.vstack([np.linalg.matrix_power(Ad, i + 1) for i in range(N)])
    T = np.zeros((4 * N, N))
    for i in range(N):
        for j in range(i + 1):
            T[4 * i : 4 * i + 4, j] = np.linalg.matrix_power(Ad, i - j) @ Bd[:, 0]
    return S, T


S, T = prediction_matrices()
H = T.T @ W @ T + R * np.eye(N)


def linear(z, future, initial=None):
    free = S @ z
    f = T.T @ W @ (free - future.ravel())
    u = box_qp(H, f)
    return u, (free + T @ u).reshape(N, 4)
