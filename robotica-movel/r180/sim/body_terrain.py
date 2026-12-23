"""Ambiente do caderno 19: a rede do 18 nos terrenos do 16, agora com pernas que se movem."""

from dataclasses import replace
from math import cos, radians, sin, tan

import numpy as np

from .body_env import HALF, LONG, SHORT, BodyEnv, Classic, draw_body, plan
from .legs import EFFORT, leg_xml
from .rl_env import PUSH_TIME
from .sensor_bench import period
from .terrain_env import HARDEST, UNITS, XS, YS, Scene, fill, heights, with_terrain

KINDS = ("plano", "rampa", "lombada", "desigual", "lateral", "inclinado")
NEW_KINDS = ("queda", "meia rampa")  # caderno 24. Fora de KINDS, para os sorteios antigos não mudarem
HARDEST = {**HARDEST, "inclinado": 8.0, "queda": 50.0, "meia rampa": 50.0}
UNITS = {**UNITS, "inclinado": "°", "queda": " mm", "meia rampa": " mm"}
SPEED = 0.25


def surface(scene):
    """Os terrenos do caderno 16 e os três que só fazem sentido com pernas."""
    x, y = np.meshgrid(XS, YS)
    if scene.kind == "inclinado":  # para o lado, começando no plano
        return y * tan(radians(scene.size)) * np.clip((x - 0.15) / 0.25, 0, 1)
    climb = np.clip((x - 0.3) / 0.2, 0, 1)
    if scene.kind == "queda":  # sobe uma rampa curta, anda no alto e cai de uma vez
        return scene.size / 1000 * climb * (x < 0.85)
    if scene.kind == "meia rampa":  # só uma roda sobe, anda no alto e desce. O sinal escolhe a roda
        return abs(scene.size) / 1000 * np.minimum(climb, np.clip((1.05 - x) / 0.2, 0, 1)) * (y * scene.size > 0)
    return heights(scene)


def draw_terrain(rng, amount=1.0, kind=None):
    robot = draw_body(rng, amount)
    pushes = tuple((start, force / 1.5) for start, force in robot.pushes)
    kind = kind or KINDS[rng.integers(len(KINDS))]
    size = amount * HARDEST[kind] * rng.uniform()
    if kind in ("rampa", "lateral", "inclinado", "meia rampa"):
        size *= rng.choice((-1, 1))
    return Scene(replace(robot, pushes=pushes), kind, float(size), int(rng.integers(2**31)), rng.uniform(1.5, 5.0))


def crossing(first=0.081, second=0.081):
    """1,2 m em linha reta e parada, com troca de altura no meio do caminho."""
    return plan([(0.5, 0, 0, first), (2.5, SPEED, 0, first), (2.3, SPEED, 0, second), (2.7, 0, 0, second)])


class BodyTerrainEnv(BodyEnv):
    """Mesmas observações e ações do caderno 18, então a rede de lá roda aqui sem mudança."""

    LEVEL = 0.095, radians(1)  # com o valor do caderno 18 a rede não aprendia a nivelar o corpo

    def _load(self, xml):
        super()._load(with_terrain(leg_xml()))

    def reset(self, *, seed=None, options=None):
        options = dict(options or {})
        if seed is not None:
            self.np_random = np.random.default_rng(seed)
        self.scene = options.get("scene") or draw_terrain(self.np_random, self.amount)
        fill(self.model, surface(self.scene))
        options.setdefault("plan", crossing(*self.np_random.uniform(SHORT, LONG, 2)))
        return super().reset(options=dict(options, robot=self.scene.robot))

    def true_pose(self):
        """Na rampa, a distância conta ao longo do piso, como os encoders medem."""
        pose = super().true_pose()
        if self.scene.kind == "rampa" and pose[0] > 0.3:
            pose[0] = 0.3 + (pose[0] - 0.3) / cos(radians(self.scene.size))
        return pose

    def _disturb(self):
        super()._disturb()
        now = self.ticks * period
        if self.scene.kind == "lateral" and self.scene.push_at <= now < self.scene.push_at + PUSH_TIME:
            yaw = self.truth[4]
            self.data.xfrc_applied[self.legs.trunk, :2] += self.scene.size * np.array([-sin(yaw), cos(yaw)])


class Leveling(Classic):
    """O clássico do caderno 18 com uma integral que usa as pernas para nivelar o corpo.

    A integral é a própria ação anterior, então ela continua certa quando outro controle dirige.
    """

    def __init__(self, env, distance=0.10, effort=EFFORT, rate=3.0):
        super().__init__(env, distance, effort)
        self.rate = rate

    def __call__(self, env):
        opposite = env.action[3] + self.rate * env.read[2] / HALF * period
        return [*super().__call__(env)[:3], float(np.clip(opposite, -1, 1))]
