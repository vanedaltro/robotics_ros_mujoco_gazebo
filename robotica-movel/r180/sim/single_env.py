"""Rede única do caderno 21: erro acumulado na entrada, recompensa mais firme perto do ponto e o professor."""

from math import hypot

import numpy as np

from .arena import BASE, LinearMPC
from .body_env import LIMIT, LOST, BodyEnv, Classic
from .body_terrain import BodyTerrainEnv
from .memory_env import SPAN, Curriculum
from .rl_env import TICKS, period

NEAR = np.array([0.03, 0.03, 0.05])  # erro em m, m e rad que já vale 1 na entrada ampliada
KI = 0.05  # torque por erro acumulado, em N·m por m·s, escolhido em robôs de validação


class ErrorSum:
    """Acrescenta o erro acumulado e repete o erro numa escala ampliada. Só usa os sensores."""

    def __init__(self, *args, **options):
        super().__init__(*args, **options)
        size = self.observation_space.shape[0] + 8
        self.observation_space = type(self.observation_space)(-10, 10, (size,), np.float32)

    def _start(self):
        super()._start()
        self.total = np.zeros(3)

    def _remember(self):
        super()._remember()
        self.total = np.clip(self.total + self.error * TICKS * period, -SPAN, SPAN)

    def basic(self):
        """A entrada do caderno 18, que a rede professora espera."""
        return super()._observation()

    def _observation(self):
        close = np.clip(np.r_[self.error / NEAR, self.total[:2] / 0.02], -5, 5)
        return np.concatenate([self.basic(), self.total / SPAN, close], dtype=np.float32)

    def _reward(self, gap, change, fell):
        """A posição pesa o mesmo no total, mas agora cresce em linha reta até 10 cm."""
        _, terms = super()._reward(gap, change, fell)
        far = hypot(*gap[:2])
        terms["posição"] = -0.05 * far**2 / (far**2 + 0.02**2) - 0.25 * min(far / 0.1, 1) - 0.05 * min(far / LOST, 1)
        return float(sum(terms.values())), terms


class SingleEnv(ErrorSum, BodyEnv):
    pass


class SingleTerrainEnv(ErrorSum, BodyTerrainEnv):
    pass


class SingleCurriculumEnv(Curriculum, SingleEnv):
    level = 1.0  # começa na faixa normal, porque a rede já chega sabendo equilibrar


class Summed:
    """Dá a um controle clássico o mesmo erro acumulado que a rede recebe."""

    def __init__(self, base, gain=KI):
        self.base, self.gain, self.total = base, gain, 0.0

    def __call__(self, env):
        self.total = float(np.clip(self.total + env.error[0] * period, -SPAN[0], SPAN[0]))
        action = list(self.base(env))
        # Sinal negativo: para ir à frente, o torque começa para trás e inclina o corpo
        action[0] = float(np.clip(action[0] - self.gain * self.total / LIMIT, -env.PEAK, env.PEAK))
        return action


def summed_lqr(env, distance=BASE[0], effort=BASE[1], gain=KI):
    return Summed(Classic(env, distance, effort), gain)


def summed_mpc(env, distance=0.02, effort=0.003, gain=0.03):
    return Summed(LinearMPC(env, distance, effort), gain)


class Teacher:
    """Torque comum do LQR com erro acumulado. Giro e servos da rede do caderno 18."""

    def __init__(self, env, network):
        self.balance, self.network = summed_lqr(env), network

    def __call__(self, env):
        if env.ticks % TICKS == 0:
            self.rest = self.network.predict(env.basic(), deterministic=True)[0][1:]
        return [self.balance(env)[0], *self.rest]
