"""Controladores do caderno 20. Todos recebem as leituras do BodyEnv e devolvem as mesmas quatro ações.

PID, LQR e MPC só diferem no torque comum. O rumo e a altura são os do Classic.
"""

from math import cos, radians

import numpy as np
from scipy.linalg import expm, solve_discrete_are

from .body_env import BodyEnv, Classic
from .controller import Balance
from .legs import EFFORT, length_for
from .mpc import D, b, box_qp, g, length, mass, r
from .rl_env import LIMIT, TICKS, period
from .sensor_bench import cfg

PLAN_PERIOD = TICKS * period  # o MPC replaneja a cada linha do pedido, 125 Hz
HORIZON = 15  # 120 ms, como nos cadernos 12 e 13


class Cascade(Classic):
    """PID dos cadernos 02, 03 e 05: posição, PI de velocidade e PD de pitch."""

    def __init__(self, env, pitch_rate=36.0, speed_rate=1.0, position=4.0, lean=3.0):
        super().__init__(env)
        middle = env.design_posture
        fall, push = middle.A[[1, 3], 2], middle.B[[1, 3]] * [1, -1]
        stiff, damping = (pitch_rate**2 + fall[1]) / push[1], 2 * 0.85 * pitch_rate / push[1]
        drift = (fall[0] * push[1] + push[0] * fall[1]) * stiff / (push[1] * stiff - fall[1])
        self.position = position
        self.loop = Balance(dict(cfg, pitch_kp_Nm_rad=stiff, pitch_kd_Nm_s_rad=damping, pitch_offset_limit_deg=lean,
                                 speed_kp_rad_s_m=1.8 * speed_rate / drift, speed_ki_rad_m=speed_rate**2 / drift,
                                 wheel_torque_limit_Nm=LIMIT * env.PEAK), 0.0, "PI")
        self.every, self.count = round(cfg["speed_period_s"] / period), 0

    def common(self, env):
        _, equilibrium = self.schedule(float(np.mean(length_for(env.command))))
        back, _, pitch, rate = self.state(env, equilibrium)
        if self.count % self.every == 0:
            wanted = env.target()[3] * cos(env.error[2]) - self.position * back
            self.loop.update_speed(pitch, env.speed, float(np.clip(wanted, -0.35, 0.35)))
        self.count += 1
        self.loop.update_pitch(pitch, rate)
        return self.loop.torque


class Weights:
    """Pesos do LQR repetidos no horizonte, com o custo de Riccati no último passo."""

    def __init__(self, posture, distance, effort):
        block = np.zeros((5, 5))
        block[:4, :4], block[:4, 4] = posture.A, posture.B
        exact = expm(PLAN_PERIOD * block)
        self.A, self.B = exact[:4, :4], exact[:4, 4]
        Q, self.R = np.diag(1 / np.square([distance, 0.20, radians(3), 1.0])), 1 / effort**2
        self.W = np.kron(np.eye(HORIZON), Q)
        self.W[-4:, -4:] = solve_discrete_are(self.A, self.B[:, None], Q, np.array([[self.R]]))


class LinearMPC(Classic):
    """Caderno 12: planeja 15 torques com o modelo linear e aplica o primeiro."""

    def __init__(self, env, distance=0.10, effort=EFFORT):
        super().__init__(env)
        self.limit = LIMIT * env.PEAK
        self.weights = w = Weights(env.design_posture, distance, effort)
        powers = [np.linalg.matrix_power(w.A, i) for i in range(HORIZON + 1)]
        self.free = np.vstack(powers[1:])
        self.forced = np.zeros((4 * HORIZON, HORIZON))
        for i in range(HORIZON):
            for j in range(i + 1):
                self.forced[4 * i:4 * i + 4, j] = powers[i - j] @ w.B
        self.H = self.forced.T @ w.W @ self.forced + w.R * np.eye(HORIZON)
        self.torques = np.zeros(HORIZON)

    def common(self, env):
        if env.ticks % TICKS == 0:
            _, equilibrium = self.schedule(float(np.mean(length_for(env.command))))
            now = self.state(env, equilibrium)
            now[1] = env.speed
            self.torques = self.solve(now, self.future(env))
        return float(self.torques[0])

    def future(self, env):
        """Posição e velocidade pedidas nos próximos passos, contadas do ponto pedido agora."""
        rows = np.minimum(np.arange(env.count + 1, env.count + HORIZON + 1), len(env.plan) - 1)
        speed = env.plan[rows, 3] * cos(env.error[2])
        path = np.zeros((HORIZON, 4))
        path[:, 0], path[:, 1] = np.cumsum(speed) * PLAN_PERIOD, speed
        return path

    def solve(self, now, future):
        return box_qp(self.H, self.forced.T @ self.weights.W @ (self.free @ now - future.ravel()), self.limit)


def dynamics(z, torque):
    """Pêndulo sobre rodas do caderno 13. Aceita vários estados de uma vez."""
    _, v, phi, w = z.T
    coupling, offset = mass * length * np.cos(phi), mass * length * np.sin(phi)
    drive = 2 * (torque - b * (v / r - w))
    f1, f2 = drive / r + offset * w**2, g * offset - drive
    det = D[0, 0] * D[1, 1] - coupling**2
    return np.array([v, (D[1, 1] * f1 - coupling * f2) / det, w, (D[0, 0] * f2 - coupling * f1) / det]).T


def rollout(z, torques):
    """torques tem uma linha por passo. Devolve um estado por passo."""
    h, path = PLAN_PERIOD, []
    for u in torques:
        k1 = dynamics(z, u)
        k2 = dynamics(z + h * k1 / 2, u)
        z = z + h * k2
        path.append(z)
    return np.array(path)


class NonlinearMPC(LinearMPC):
    """Caderno 13: o mesmo custo, com o seno e o cosseno no modelo e duas voltas de Gauss-Newton."""

    def solve(self, now, future, rounds=2, tiny=1e-20):
        u, w = np.r_[self.torques[1:], self.torques[-1]], self.weights
        for _ in range(rounds):
            probes = u[:, None] + np.eye(HORIZON) * 1j * tiny
            path = rollout(np.tile(now.astype(complex), (HORIZON, 1)), probes)  # passo, torque perturbado, estado
            slope = (path.imag / tiny).transpose(0, 2, 1).reshape(4 * HORIZON, HORIZON)
            error = (path[:, 0].real - future).ravel() - slope @ u
            u = box_qp(slope.T @ w.W @ slope + w.R * np.eye(HORIZON), slope.T @ w.W @ error, self.limit)
        return u


BASE = (0.03, 0.003)  # melhor LQR de sim.arena_tune: erro aceito em metros e torque aceito em N·m
SHARE = np.array([0.4, 0.4, 0.3, 0.3])  # parte de cada comando que a rede pode somar ao clássico


class Residual:
    """Clássico mais uma correção limitada da rede, a ideia do caderno 15 nas quatro ações."""

    def __init__(self, base, correction):
        self.base, self.correction = base, SHARE * np.clip(correction, -1, 1)

    def __call__(self, env):
        return np.add(self.base(env), self.correction)


class ResidualEnv(BodyEnv):
    def reset(self, **options):
        out = super().reset(**options)
        self.base = Classic(self, *BASE)
        return out

    def step(self, correction):
        return super().step(Residual(self.base, correction))


class ResidualPolicy:
    def __init__(self, model, env):
        self.model, self.base = model, Classic(env, *BASE)

    def predict(self, obs, deterministic=True):
        return Residual(self.base, self.model.predict(obs, deterministic=deterministic)[0]), None
