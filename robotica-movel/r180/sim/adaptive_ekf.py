"""Equações, ajustes e proteção dos giroscópios do caderno 09."""

import numpy as np
from .ekf_bench import Settings, observation

Q0 = np.diag(
    [
        4e-12,
        4e-12,
        1e-12,
        3.57562011e-7,
        6.4e-11,
        4e-12,
        1.28479131e-6,
        3.6e-11,
        6.4e-11,
    ]
)
R0 = np.diag([3.83059605e-9, 1.08106101e-6, 3.05216467e-6, 2.60214497e-3])


def adapt(memory, score):
    # Média com sinal do desacordo entre rodas e previsão de giro
    mean = 0.96 * memory + 0.04 * np.clip(score[1], -4, 4)
    level = np.clip((abs(mean) - 0.42) / 0.58, 0, 1)
    extra = (level * 0.00045) ** 2
    weight = np.maximum(1.0, abs(score) / 3.0) ** 4
    weight[1] = weight[0]  # suspeitar do contador se o avanço também saltou
    if abs(score[0]) > 5:
        weight[:2] = 1e8
        return memory, 0.0, np.minimum(weight, 1e8)
    return mean, extra, np.minimum(weight, 1e8)


def update(x, P, H, nu, R):
    S = H @ P @ H.T + R
    K = np.linalg.solve(S, H @ P).T
    A = np.eye(len(x)) - K @ H
    cov = A @ P @ A.T + K @ R @ K.T
    return x + K @ nu, (cov + cov.T) / 2


class Filter:
    def __init__(self, mode):
        self.mode = mode
        self.memory = 0.0
        self.settings = Settings(Q0.copy(), R0.copy(), 0.0014)

    def correct(self, x, P, z, theta0, R):
        expected, H = observation(x, theta0)
        nu = z - expected
        S = H @ P @ H.T + R
        score = nu / np.sqrt(S.diagonal())
        self.memory, extra, factors = adapt(self.memory, score)
        if self.mode != "Adaptativo":
            extra = 0.0
        if self.mode == "Fixo":
            factors = np.ones(4)
        self.settings.Q[8, 8] = Q0[8, 8] + extra
        x, P = update(x, P, H, nu, R * factors)
        return x, P, np.r_[self.memory, score, factors]


class Jump:
    def __init__(self, limit, gain):
        self.limit = limit
        self.gain = gain
        self.last = None
        self.target = self.offset = 0.0

    def clean(self, value, expected_change=0.0):
        delta = 0.0 if self.last is None else value - self.last - expected_change
        self.last = value
        if abs(delta) > self.limit:
            self.target = 0.0 if delta * self.target < 0 else delta
        self.offset += self.gain * (self.target - self.offset)
        return value - self.offset
