"""Memória e currículo para a rede única. A teoria está no T16."""

from collections import deque

import gymnasium as gym
import numpy as np

from .body_env import BodyEnv
from .body_terrain import BodyTerrainEnv
from .rl_env import TICKS, period

SPACING, PAST = 5, 12  # uma leitura a cada 40 ms, doze vezes: meio segundo
SPAN = np.array([0.10, 0.10, 0.35])  # limite do erro acumulado à frente, ao lado (m·s) e de rumo (rad·s)
LOWEST, HIGHEST = 0.3, 1.6  # níveis do currículo. O nível 1 é a faixa do caderno 18
UP, DOWN = 0.03, 0.10  # o nível para de subir quando cerca de 77% dos ensaios dão certo


class Memory:
    """Acrescenta à entrada leituras espaçadas e o erro acumulado, calculados só com os sensores."""

    def __init__(self, *args, **options):
        super().__init__(*args, **options)
        size = self.observation_space.shape[0] + PAST * 16 + len(SPAN)
        self.observation_space = type(self.observation_space)(-10, 10, (size,), np.float32)

    def _start(self):
        super()._start()
        self.total = np.zeros(len(SPAN))
        self.past = deque([self.frames[-1]] * SPACING * PAST, maxlen=SPACING * PAST)

    def _remember(self):
        super()._remember()
        self.total = np.clip(self.total + self.error * TICKS * period, -SPAN, SPAN)
        self.past.append(self.frames[-1])

    def _observation(self):
        spaced = list(self.past)[::SPACING]  # da leitura mais antiga para a mais nova
        return np.concatenate([super()._observation(), np.clip(np.concatenate(spaced), -10, 10), self.total / SPAN],
                              dtype=np.float32)


class Curriculum:
    """Cada robô tem o seu nível. Sobe um pouco quando completa o ensaio e desce mais quando cai.

    O sorteio usa entre zero e o nível, para os casos fáceis nunca sumirem.
    """

    level, survived = LOWEST, None

    def reset(self, *, seed=None, options=None):
        if self.survived is not None:
            self.level = float(np.clip(self.level + (UP if self.survived else -DOWN), LOWEST, HIGHEST))
            self.survived = None
        gym.Env.reset(self, seed=seed)  # a semente vale também para o sorteio do nível
        self.amount = self.level * (self.np_random.uniform() ** 0.5)  # a raiz sorteia mais perto do nível
        return super().reset(options=options)

    def step(self, action):
        out = super().step(action)
        if out[2] or out[3]:
            self.survived = not out[2]
        return out


class MemoryEnv(Memory, BodyEnv):
    pass


class MemoryTerrainEnv(Memory, BodyTerrainEnv):
    pass


class CurriculumEnv(Curriculum, BodyEnv):
    pass


class MemoryCurriculumEnv(Curriculum, Memory, BodyEnv):
    pass
