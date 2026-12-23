"""Caderno 22: a velocidade passa a usar as rodas e o acelerômetro da IMU.

A roda que patina gira sem o robô andar, e a velocidade medida dá um salto. O acelerômetro não depende do chão:
ele diz se o corpo mudou mesmo de velocidade.
"""

from collections import deque
from math import cos, sin

import numpy as np

from .body_env import MAX_SPEED, MAX_TURN, BodyEnv, Classic
from .body_terrain import BodyTerrainEnv
from .legs import length_for
from .sensor_bench import period, ref
from .single_env import ErrorSum

GRAVITY = 9.81
BOARD = np.array(ref["imu_body_approx_rel_trunk_m"])  # placa vista do quadril, medida no CAD
# Números do T10. O ruído tem folga de 4 vezes sobre a ficha do MPU6050, para a vibração dos motores.
ACCEL_NOISE = 0.10  # m/s²
ACCEL_BIAS = 0.30  # m/s², cerca de 30 mg: entre o módulo bem calibrado (10 mg) e o sem calibração (50 a 80 mg)


class SpeedFilter:
    """Soma a aceleração e corrige devagar com as rodas, a menos que as duas discordem demais.

    É um Kalman de ganho fixo com dois estados: a velocidade e o desvio do acelerômetro.
    """

    def __init__(self, gain=0.05, learn=0.10, gate=0.10, patience=75):
        self.gain, self.learn, self.gate, self.patience = gain, learn, gate, patience
        self.value, self.bias, self.outside = None, 0.0, 0

    def __call__(self, wheels, acceleration):
        if self.value is None:
            self.value = wheels
        self.value += (acceleration - self.bias) * period
        gap = wheels - self.value
        self.outside = self.outside + 1 if abs(gap) > self.gate else 0
        # Discordância longa é erro do acelerômetro, não patinada: volta a ouvir as rodas
        if abs(gap) <= self.gate or self.outside > self.patience:
            self.value += self.gain * gap
            self.bias -= self.learn * gap
        return self.value


class Imu:
    """Troca a velocidade das rodas pela combinada. Todos os controles leem a mesma.

    A posição continua só com as rodas: a que patina costuma voltar, e o erro da soma fica em poucos milímetros.
    """

    def _start(self):
        self.filter = None
        super()._start()
        self.filter = SpeedFilter()
        self.accel_bias = self.robot.noise * ACCEL_BIAS * self.np_random.uniform(-1, 1, 3)
        self.moving = self.board()[1]
        self.felt = np.array([0, 0, GRAVITY])

    def board(self):
        """Orientação do corpo e velocidade da placa no mundo."""
        turn = self.data.xmat[self.legs.trunk].reshape(3, 3)
        return turn, self.data.qvel[:3] + turn @ np.cross(self.data.qvel[3:6], BOARD)

    def accelerometer(self):
        """Força por massa nos eixos da placa. Entrega a leitura do período anterior, pelo atraso do filtro interno."""
        turn, now = self.board()
        force = turn.T @ ((now - self.moving) / period + [0, 0, GRAVITY])
        noise = self.robot.noise * ACCEL_NOISE * self.np_random.standard_normal(3)
        self.moving, late, self.felt = now, self.felt, force + self.accel_bias + noise
        return late

    def lever(self):
        """Altura da placa acima do eixo. O comprimento da perna vem do ângulo pedido aos servos."""
        return float(np.mean(length_for(self.command))) + BOARD[2]

    def _sense(self):
        super()._sense()
        if self.filter is None:
            return
        pitch, pitch_rate, roll = self.read[:3]
        x, y, z = self.accelerometer()
        ahead = x * cos(pitch) + (y * sin(roll) + z * cos(roll)) * sin(pitch)
        swing = self.lever() * pitch_rate  # a placa anda mais que o eixo quando o corpo balança
        self.speed = self.filter(self.speed + swing, ahead) - swing


class ImuEnv(Imu, ErrorSum, BodyEnv):
    pass


class ImuTerrainEnv(Imu, ErrorSum, BodyTerrainEnv):
    pass


class GyroLQR(Classic):
    """LQR com mais peso no giro: em vez da velocidade do eixo, usa a de um ponto `lever` metros acima dele."""

    def __init__(self, env, distance=0.03, effort=0.003, lever=0.06):
        super().__init__(env, distance, effort)
        self.lever = lever

    def state(self, env, equilibrium):
        state = super().state(env, equilibrium)
        state[1] += self.lever * state[3]
        return state


class Student(ErrorSum):
    """O que a rede do caderno 22 lê: a entrada do 21, o passado recente e o pedido dos próximos 120 ms.

    O passado tem duas partes: 256 ms com todas as leituras e 0,96 s com uma a cada 40 ms.
    """

    FINE = [0, 1, 2, 4, 12]  # inclinação, giro, rolagem, velocidade e torque pedido
    COARSE = [0, 4, 6]  # inclinação, velocidade e erro para a frente
    AHEAD = np.array([3, 6, 10, 15])  # passos de 8 ms à frente no pedido, como o MPC

    def __init__(self, *args, **options):
        super().__init__(*args, **options)
        size = self.observation_space.shape[0] + 32 * len(self.FINE) + 24 * len(self.COARSE) + 2 * len(self.AHEAD)
        self.observation_space = type(self.observation_space)(-10, 10, (size,), np.float32)

    def _start(self):
        super()._start()
        self.past = deque([self._reading()] * 120, maxlen=120)

    def _remember(self):
        super()._remember()
        self.past.append(self._reading())

    def _observation(self):
        past = np.clip(np.array(self.past), -10, 10)
        rows = np.minimum(self.count + self.AHEAD, len(self.plan) - 1)
        ahead = self.plan[rows][:, 3:5] / [MAX_SPEED, MAX_TURN]
        parts = [super()._observation(), past[-32:, self.FINE], past[::-5, self.COARSE], ahead]
        return np.concatenate([np.ravel(part) for part in parts]).astype(np.float32)


class StudentEnv(Imu, Student, BodyEnv):
    pass


class StudentTerrainEnv(Imu, Student, BodyTerrainEnv):
    pass
