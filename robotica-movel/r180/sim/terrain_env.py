"""Ambiente do caderno 16. O robô percorre 1,2 m sobre rampa, lombada ou piso desigual, com rumo livre."""

from collections import deque
from dataclasses import dataclass
from math import atan2, cos, hypot, radians, sin, tan
from xml.etree import ElementTree as ET

import gymnasium as gym
import mujoco as mj
import numpy as np

from .model import build_xml, vector
from .rl_env import (FALL, FRAMES, K, LIMIT, NOISE, PUSH_TIME, RESIDUAL, SCALES, TICKS,
                     BalanceEnv, Robot, draw)
from .sensor_bench import cfg, height, kd, kp, period, radius, ref, step, theta_eq, track

KINDS = ("plano", "rampa", "lombada", "desigual", "lateral")
HARDEST = {"plano": 0.0, "rampa": 15.0, "lombada": 12.0, "desigual": 20.0, "lateral": 2.5}
UNITS = {"plano": "", "rampa": "°", "lombada": " mm", "desigual": " mm", "lateral": " N"}
TURN = 0.2 * LIMIT  # limite da correção de rumo
SLIP = 0.10  # desacordo em m/s entre as rodas e o giroscópio que indica uma roda girando em falso
SIDE_SCALES = np.array([radians(10), 2.0, radians(10), 2.0])  # roll, taxa, yaw, taxa
SIDE_NOISE = np.array([radians(0.1), radians(0.3), radians(0.1), radians(0.3)])

CELL = 0.01
XS = np.arange(-0.6, 2.2 + CELL / 2, CELL)
YS = np.arange(-0.4, 0.4 + CELL / 2, CELL)
RANGE = 0.4  # o mapa de alturas vai de -0,4 a +0,4 m

DISTANCE, SPEED, START, RAMP_UP = 1.2, 0.25, 0.5, 0.5  # m, m/s, s, s


@dataclass(frozen=True)
class Scene:
    """Um robô e um desafio. size é graus na rampa, mm na lombada e no piso desigual, N no empurrão."""

    robot: Robot = Robot()
    kind: str = "plano"
    size: float = 0.0
    seed: int = 0
    push_at: float = 3.0


def draw_scene(rng, amount=1.0):
    robot = draw(rng, amount)
    kind = KINDS[rng.integers(len(KINDS))]
    size = amount * HARDEST[kind] * rng.uniform(0, 1)
    if kind in ("rampa", "lateral"):
        size *= rng.choice((-1, 1))
    small = tuple((start, force / 3) for start, force in robot.pushes)  # empurrões de até 1 N
    robot = Robot(**{**robot.__dict__, "pushes": small, "tilt": robot.tilt / 2})
    return Scene(robot, kind, size, int(rng.integers(2**31)), rng.uniform(1.5, 5.0))


def heights(scene):
    """Altura do piso em m, uma linha por Y e uma coluna por X. O robô parte sempre do plano."""
    x, y = np.meshgrid(XS, YS)
    if scene.kind == "rampa":
        return np.maximum(x - 0.3, 0) * tan(radians(scene.size))
    if scene.kind == "lombada":
        bump = lambda center, width: np.where(abs(x - center) < width / 2,
                                              np.cos(np.pi * (x - center) / width) ** 2, 0)
        # A segunda lombada só passa sob a roda esquerda.
        return scene.size / 1000 * (bump(0.45, 0.08) + bump(0.85, 0.08) * (y > 0))
    if scene.kind == "desigual":
        return scene.size / 1000 * rough(scene.seed) * np.clip((x - 0.12) / 0.1, 0, 1)
    return np.zeros_like(x)


def rough(seed):
    """Ondas aleatórias com comprimentos de 8 a 30 cm. O pico é 1 e o fundo é 0."""
    rng = np.random.default_rng(seed)
    x, y = np.meshgrid(XS, YS)
    surface = np.zeros_like(x)
    for _ in range(20):
        wave, angle = 2 * np.pi / rng.uniform(0.08, 0.30), rng.uniform(0, 2 * np.pi)
        surface += np.sin(wave * (x * cos(angle) + y * sin(angle)) + rng.uniform(0, 2 * np.pi)) / wave
    return (surface - surface.min()) / (surface.max() - surface.min())


def target(t):
    """Posição e velocidade desejadas, com partida e chegada suaves."""
    cruise = DISTANCE / SPEED - RAMP_UP
    t = t - START
    speed = SPEED * max(0.0, min(1.0, t / RAMP_UP, (cruise + 2 * RAMP_UP - t) / RAMP_UP))
    if t <= 0:
        return 0.0, 0.0
    if t < RAMP_UP:
        return speed * t / 2, speed
    if t < RAMP_UP + cruise:
        return SPEED * (t - RAMP_UP / 2), SPEED
    left = max(0.0, cruise + 2 * RAMP_UP - t)
    return DISTANCE - speed * left / 2, speed


def ground_speed(left, right, yaw_rate, previous):
    """Velocidade do eixo pelas rodas, em m/s. Sem acordo com o giroscópio, vale a roda mais coerente.

    Uma roda sem carga dispara. A média das duas diria que o robô disparou, e o LQR reagiria a isso.
    """
    left, right = left + yaw_rate * track / 2, right - yaw_rate * track / 2
    if abs(right - left) < SLIP:
        return (left + right) / 2
    return min(left, right, key=lambda speed: abs(speed - previous))


def terrain_xml(cad=False):
    return with_terrain(build_xml(ref, cfg, cad))


def with_terrain(xml):
    """O piso plano dá lugar a um mapa de alturas, preenchido a cada tentativa."""
    root = ET.fromstring(xml)
    ET.SubElement(root.find("asset"), "hfield", name="terrain", nrow=str(len(YS)), ncol=str(len(XS)),
                  size=vector([(XS[-1] - XS[0]) / 2, (YS[-1] - YS[0]) / 2, 2 * RANGE, 0.05]))
    floor = root.find(".//geom[@name='floor']")
    floor.attrib.pop("size")
    floor.set("type", "hfield")
    floor.set("hfield", "terrain")
    floor.set("pos", vector([(XS[0] + XS[-1]) / 2, 0, -RANGE]))
    return ET.tostring(root, encoding="unicode")


def fill(model, surface):
    model.hfield_data[:] = ((surface + RANGE) / (2 * RANGE)).ravel()


class TerrainEnv(BalanceEnv):
    """Duas ações: correção do torque comum, até 40%, e do torque diferencial, até 20%."""

    def __init__(self, amount=1.0, duration=8.0, gain=K, check_wheels=True):
        self.amount, self.gain, self.check_wheels = amount, gain, check_wheels
        self.decisions = round(duration / (TICKS * period))
        self.action_space = gym.spaces.Box(-1, 1, (2,), np.float32)
        self.observation_space = gym.spaces.Box(-10, 10, (12 * FRAMES,), np.float32)
        self._load(terrain_xml())

    def reset(self, *, seed=None, options=None):
        gym.Env.reset(self, seed=seed)
        self.scene = (options or {}).get("scene") or draw_scene(self.np_random, self.amount)
        self.robot = self.scene.robot
        fill(self.model, heights(self.scene))
        self._build()
        self._place()
        self.queue = deque([(0.0, 0.0)] * self.robot.delay)
        self.frames = deque([np.zeros(12)] * FRAMES, maxlen=FRAMES)
        self.count, self.ticks, self.action = 0, 0, np.zeros(2)
        self.applied = (0.0, 0.0)
        self.travelled, self.speed = 0.0, 0.0
        self.wheels = self._wheel_angles(self._attitude()[0])
        self._sense()
        self._remember()
        return self._observation(), {}

    def _attitude(self):
        w, x, y, z = self.data.qpos[3:7]
        rate_x, rate_y, rate_z = self.data.qvel[3:6]
        up_x, up_y, up_z = 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)
        pitch, roll = atan2(-up_x, hypot(up_y, up_z)), atan2(up_y, up_z)
        yaw = atan2(2 * (x * y + w * z), 1 - 2 * (y * y + z * z))
        pitch_rate = rate_y * cos(roll) - rate_z * sin(roll)
        yaw_rate = (rate_y * sin(roll) + rate_z * cos(roll)) / max(cos(pitch), 0.1)
        return pitch, pitch_rate, roll, rate_x, yaw, yaw_rate

    def _wheel_angles(self, pitch):
        return pitch + self.data.qpos[7:9]

    def _odometry(self, pitch, yaw_rate):
        """Distância e velocidade pelos encoders. Se as duas rodas patinam, erram, como no robô real."""
        angles = self._wheel_angles(pitch)
        left, right = radius * (angles - self.wheels) / period
        self.wheels = angles
        self.speed = ground_speed(left, right, yaw_rate, self.speed) if self.check_wheels else (left + right) / 2
        self.travelled += self.speed * period

    def _sense(self):
        pitch, pitch_rate, *side = self._attitude()
        goal, speed = target(self.ticks * period)
        self._odometry(pitch, side[3])
        q = self.data.qpos
        yaw = side[2]
        self.axle = q[:2] - height * sin(pitch) * np.array([cos(yaw), sin(yaw)])
        self.goal = goal
        self.lean, self.side = pitch - theta_eq, np.array(side)
        self.error = np.array([self.travelled - goal, self.speed - speed, self.lean, pitch_rate])
        noise = self.robot.noise * self.np_random.standard_normal(8)
        self.estimate = self.error + [0, 0, self.robot.pitch_bias, 0] + NOISE * noise[:4]
        self.side_estimate = self.side + SIDE_NOISE * noise[4:]
        self.request = float(-self.gain @ self.estimate)
        self.base = float(np.clip(self.request, -LIMIT, LIMIT))
        self.turn = float(-kp * self.side_estimate[2] - kd * self.side_estimate[3])

    def _remember(self):
        self.frames.append(np.r_[
            self.estimate / SCALES, self.base / LIMIT, self.action[0],
            self.side_estimate / SIDE_SCALES, np.clip(self.turn / LIMIT, -1, 1), self.action[1],
        ])

    def _command(self, action):
        """O equilíbrio tem prioridade. O rumo usa o torque que sobra."""
        common = float(np.clip(self.request + RESIDUAL * action[0], -LIMIT, LIMIT))
        margin = LIMIT - abs(common)
        turn = float(np.clip(self.turn + TURN * action[1], -margin, margin))
        return common - turn, common + turn

    def _advance(self, torque):
        self.queue.append(torque)
        self.applied = self.queue.popleft()
        now = self.ticks * period
        active = lambda start: start <= now < start + PUSH_TIME
        forward = sum(force for start, force in self.robot.pushes if active(start))
        sideways = self.scene.size if self.scene.kind == "lateral" and active(self.scene.push_at) else 0.0
        self.data.xfrc_applied[self.trunk, :2] = forward, sideways
        self.data.ctrl[:] = self.robot.motor * np.array(self.applied)
        mj.mj_step(self.model, self.data, nstep=round(period / step))
        self.ticks += 1
        self._sense()

    def step(self, action):
        action = np.clip(np.asarray(action, float), -1, 1)
        for _ in range(TICKS):
            self._advance(self._command(action))
        change, self.action = action - self.action, action
        self._remember()
        self.count += 1
        fell = (abs(self.lean + theta_eq) >= FALL or abs(self.side[0]) >= FALL
                or abs(self.error[0]) >= 0.6 or abs(self.axle[1]) >= 0.3)
        reward, terms = self._reward(action, change, fell)
        return self._observation(), reward, bool(fell), self.count >= self.decisions, terms

    def _reward(self, action, change, fell):
        """Mesma regra do caderno 15: as penalidades somam menos que 1."""
        x, v = self.error[:2]
        effort = np.array(self.applied) / LIMIT
        terms = {
            "vivo": 1.0,
            "posição": -0.40 * x**2 / (x**2 + 0.05**2),
            "velocidade": -0.10 * min((v / 0.40) ** 2, 1.0),
            "inclinação": -0.05 * min((self.lean / radians(12)) ** 2, 1.0),
            "rumo": -0.15 * min((self.side[2] / radians(10)) ** 2, 1.0),
            "energia": -0.05 * float(np.mean(effort**2)),
            "correção": -0.02 * float(np.mean(action**2)),
            "oscilação": -0.04 * float(np.mean(change**2)),
            "saturação": -0.05 * float(np.any(abs(effort) > 0.99)),
            "queda": -50.0 * fell,
        }
        return float(sum(terms.values())), terms


FLAT = [0, 1, 2, 3, 4, 5]  # colunas da observação que o caderno 15 também tem


class CommonOnly(gym.Wrapper):
    """Mostra os terrenos com a observação e a ação do caderno 15. Serve para continuar aquele treino."""

    def __init__(self, env):
        super().__init__(env)
        self.action_space = gym.spaces.Box(-1, 1, (1,), np.float32)
        self.observation_space = gym.spaces.Box(-10, 10, (len(FLAT) * FRAMES,), np.float32)

    def reset(self, **options):
        obs, info = self.env.reset(**options)
        return flat_view(obs), info

    def step(self, action):
        obs, *rest = self.env.step([float(action[0]), 0.0])
        return flat_view(obs), *rest


def flat_view(obs):
    return obs.reshape(FRAMES, -1)[:, FLAT].ravel()
