"""Ambiente de treino do caderno 15. LQR a 250 Hz por dentro, política a 125 Hz por fora."""

from collections import deque
from dataclasses import dataclass, replace
from math import asin, cos, radians, sin

import gymnasium as gym
import mujoco as mj
import numpy as np
from scipy.linalg import solve_discrete_are, expm

from .model import build_xml
from .mpc import A, B
from .sensor_bench import cfg, height, period, radius, ref, step, theta_eq

LIMIT = cfg["wheel_torque_limit_Nm"]
RESIDUAL = 0.4 * LIMIT
TICKS = 2  # períodos do LQR por decisão da política
FRAMES = 3  # leituras recentes que a política enxerga
FALL = radians(cfg["fall_angle_deg"])
TRACK = 1.0  # distância em m que encerra o episódio
SCALES = np.array([0.10, 0.30, radians(6), 2.0])  # x, v, pitch, taxa
PUSH_TIME = 0.10


def lqr_gain(distance=0.10):
    """Projeto do caderno 10. O padrão é o ajuste Base, com escala de posição de 10 cm."""
    block = np.zeros((5, 5))
    block[:4, :4], block[:4, 4] = A, B
    E = expm(period * block)
    Ad, Bd = E[:4, :4], E[:4, 4:]
    Q = np.diag(1 / np.square([distance, 0.20, radians(3), 1.0]))
    R = np.array([[1 / 0.0125**2]])
    P = solve_discrete_are(Ad, Bd, Q, R)
    return np.linalg.solve(R + Bd.T @ P @ Bd, Bd.T @ P @ Ad)[0]


K = lqr_gain()


@dataclass(frozen=True)
class Robot:
    """Um robô possível e o que acontece com ele. O padrão é o robô nominal, sem perturbação."""

    mass: float = 1.0  # fator da massa e da inércia do corpo
    com_x: float = 0.0  # deslocamento do centro de massa em m
    com_z: float = 0.0
    friction: float = cfg["floor_friction"][0]
    damping: float = 1.0  # fator do atrito viscoso das rodas
    motor: float = 1.0  # torque real / torque pedido
    delay: int = 0  # atraso do comando em períodos de 4 ms
    pitch_bias: float = 0.0  # erro fixo do pitch estimado em rad
    noise: float = 0.0  # fator do ruído das estimativas
    tilt: float = 0.0  # inclinação inicial em relação ao equilíbrio nominal, em rad
    pushes: tuple = ()  # pares (instante em s, força em N) de 0,1 s


NOISE = np.array([0.0005, 0.01, radians(0.1), radians(0.3)])


def draw(rng, amount=1.0):
    """Sorteia um robô. amount=0 devolve o nominal e amount=1 usa a faixa inteira."""

    def around(center, spread):
        return center + amount * spread * rng.uniform(-1, 1)

    pushes = tuple(
        (rng.uniform(*window), amount * rng.uniform(-3.0, 3.0))
        for window in ((0.5, 2.0), (3.0, 4.5))
    )
    return Robot(
        mass=around(1.0, 0.20),
        com_x=around(0.0, 0.002),
        com_z=around(0.0, 0.008),
        friction=Robot.friction + amount * rng.uniform(-0.4, 0.2),
        damping=1.0 + amount * rng.uniform(0, 20),
        motor=1.0 - amount * rng.uniform(0, 0.25),
        delay=round(amount * rng.integers(0, 4)),
        pitch_bias=around(0.0, radians(0.7)),
        noise=amount,
        tilt=around(0.0, radians(6)),
        pushes=pushes,
    )


class BalanceEnv(gym.Env):
    """mode="residual" soma a política ao LQR. mode="puro" dá o torque inteiro à política."""

    def __init__(self, mode="residual", amount=1.0, duration=6.0, same_robot=False, gain=K):
        if mode not in ("residual", "puro"):
            raise ValueError(mode)
        self.mode, self.amount, self.same_robot = mode, amount, same_robot
        self.gain = gain
        self.decisions = round(duration / (TICKS * period))
        self.action_space = gym.spaces.Box(-1, 1, (1,), np.float32)
        self.observation_space = gym.spaces.Box(-10, 10, (6 * FRAMES,), np.float32)
        self._load(build_xml(ref, cfg))

    def _load(self, xml):
        self.model = mj.MjModel.from_xml_string(xml)
        self.data = mj.MjData(self.model)
        self.trunk = self.model.body("trunk").id
        self.nominal = {
            name: getattr(self.model, name).copy()
            for name in ("body_mass", "body_inertia", "body_ipos", "geom_friction", "dof_damping")
        }

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        robot = (options or {}).get("robot")
        self.robot = robot or self._draw()
        self._build()
        self._place()
        self.queue = deque([0.0] * self.robot.delay)
        self.frames = deque([np.zeros(6)] * FRAMES, maxlen=FRAMES)
        self.count, self.ticks, self.action = 0, 0, 0.0
        self._sense()
        self._remember()
        return self._observation(), {}

    def _draw(self):
        robot = draw(self.np_random, self.amount)
        if self.same_robot:  # só a situação muda, o corpo é sempre o nominal
            robot = Robot(noise=robot.noise, tilt=robot.tilt, pushes=robot.pushes)
        return robot

    def _build(self):
        robot, model = self.robot, self.model
        for name, value in self.nominal.items():
            getattr(model, name)[:] = value
        model.body_mass[self.trunk] *= robot.mass
        model.body_inertia[self.trunk] *= robot.mass
        model.body_ipos[self.trunk] += [robot.com_x, 0, robot.com_z]
        model.geom_friction[:, 0] = robot.friction
        model.dof_damping[6:8] *= robot.damping
        mj.mj_setConst(model, self.data)

    def _place(self):
        angle = theta_eq + self.robot.tilt
        mj.mj_resetData(self.model, self.data)
        self.data.qpos[:3] = height * sin(angle), 0, radius + height * cos(angle)
        self.data.qpos[3:7] = cos(angle / 2), 0, sin(angle / 2), 0
        mj.mj_forward(self.model, self.data)

    def _sense(self):
        """Estado verdadeiro e estimativa. O erro imita a saída de um filtro, não um sensor bruto."""
        q, v = self.data.qpos, self.data.qvel
        angle = asin(max(-1.0, min(1.0, 2 * (q[3] * q[5] - q[4] * q[6]))))
        self.truth = np.array(
            [q[0] - height * sin(angle), v[0] - height * cos(angle) * v[4], angle - theta_eq, v[4]]
        )
        self.estimate = self.truth + [0, 0, self.robot.pitch_bias, 0]
        if self.robot.noise:
            self.estimate += self.robot.noise * NOISE * self.np_random.standard_normal(4)
        self.request = float(-self.gain @ self.estimate)
        self.base = float(np.clip(self.request, -LIMIT, LIMIT))

    def _remember(self):
        self.frames.append(np.r_[self.estimate / SCALES, self.base / LIMIT, self.action])

    def _observation(self):
        return np.clip(np.concatenate(self.frames), -10, 10).astype(np.float32)

    def _command(self, action):
        """Soma antes de limitar. Numa emergência o pedido do LQR passa muito do limite
        e a correção não consegue tirar torque dele."""
        if self.mode == "puro":
            return LIMIT * action
        return float(np.clip(self.request + RESIDUAL * action, -LIMIT, LIMIT))

    def _advance(self, torque):
        self.queue.append(torque)
        self.applied = self.queue.popleft()
        now = self.ticks * period
        force = sum(f for start, f in self.robot.pushes if start <= now < start + PUSH_TIME)
        self.data.xfrc_applied[self.trunk, 0] = force
        self.data.ctrl[:] = self.robot.motor * self.applied
        mj.mj_step(self.model, self.data, nstep=round(period / step))
        self.ticks += 1
        self._sense()

    def step(self, action):
        action = float(np.clip(action[0], -1, 1))
        for _ in range(TICKS):
            self._advance(self._command(action))
        change, self.action = action - self.action, action
        self._remember()
        self.count += 1
        fell = abs(self.truth[2] + theta_eq) >= FALL or abs(self.truth[0]) >= TRACK
        reward, terms = self._reward(action, change, fell)
        return self._observation(), reward, bool(fell), self.count >= self.decisions, terms

    def _reward(self, action, change, fell):
        """As penalidades somam menos que 1. Assim, seguir em pé sempre vale mais que cair logo."""
        x, v, lean, _ = self.truth
        effort = self.applied / LIMIT
        terms = {
            "vivo": 1.0,
            "posição": -0.5 * x**2 / (x**2 + 0.05**2),
            "velocidade": -0.1 * min((v / 0.40) ** 2, 1.0),
            "inclinação": -0.1 * min((lean / radians(12)) ** 2, 1.0),
            "energia": -0.05 * effort**2,
            "correção": -0.02 * action**2,
            "oscilação": -0.04 * change**2,
            "saturação": -0.05 * (abs(effort) > 0.99),
            "queda": -50.0 * fell,
        }
        return float(sum(terms.values())), terms


def only(name, robot):
    """Robô nominal com um único fator do sorteio. Serve para descobrir o que derruba o LQR."""
    return replace(Robot(), **{name: getattr(robot, name)})
