"""Professor do caderno 22: um MPC que conhece o robô sorteado e o estado sem ruído. Só existe no simulador."""

from math import atan2, cos, sin

import numpy as np
from scipy.linalg import expm

from .arena import LinearMPC
from .body_env import HALF, LIMIT, MIDDLE, TURN, Classic
from .legs import length_for, posture, servo_for
from .rl_env import TICKS, period
from .terrain_env import track


class TruePlant:
    """O robô sorteado no lugar do robô do projeto."""

    def __init__(self, env):
        self.design, self.design_posture, self.PEAK = env.legs, posture(env.legs, 0.0), env.PEAK


class TrueState:
    """O ambiente visto sem ruído nem viés. O resto passa direto."""

    def __init__(self, env):
        self._env = env
        self.read, self.error = env.truth, env._gap(env.true_pose())

    def __getattr__(self, name):
        return getattr(self._env, name)


def lean(env):
    """Quanto o centro de massa do corpo e das pernas está à frente do eixo, em rad. Zero é o equilíbrio.

    Vem das posições reais. O ângulo da tabela erra 0,3°, porque a perna cede um pouco com o peso.
    """
    model, data, wheels = env.model, env.data, list(env.legs.wheel_body)
    masses = model.body_mass.copy()
    masses[wheels] = 0
    arm = masses @ data.xipos / masses.sum() - data.xpos[wheels].mean(axis=0)
    yaw = env.truth[4]
    return float(atan2(arm[0] * cos(yaw) + arm[1] * sin(yaw), arm[2]))


def step_model(plant):
    """Modelo linear exato para um período de 4 ms."""
    block = np.zeros((5, 5))
    block[:4, :4], block[:4, 4] = plant.A, plant.B
    exact = expm(period * block)
    return exact[:4, :4], exact[:4, 4]


class KnowingMPC(LinearMPC):
    """Planeja com a massa, o centro de massa, o motor e o atraso verdadeiros.

    reach limita o erro de posição que ele enxerga: perto do ponto é firme, longe não inclina demais.
    drop escolhe o ponto do corpo cuja velocidade é controlada, em metros abaixo do quadril.
    """

    def __init__(self, env, distance=0.0125, effort=0.0025, drop=0.04, reach=0.05):
        plant = TruePlant(env)
        super().__init__(plant, distance, effort)
        self.A, self.B = step_model(plant.design_posture)
        self.drop, self.reach = drop, reach

    def now(self, env):
        """Estado de quando o torque decidido agora chegar às rodas."""
        yaw, (vx, vy) = env.read[4], env.data.qvel[:2]
        state = self.state(env, 0.0)
        state[2] = lean(env)
        wanted = env.target()[3] * cos(env.error[2])
        state[1] = vx * cos(yaw) + vy * sin(yaw) - wanted
        for pair in list(env.queue)[:env.robot.delay]:
            state = self.A @ state + self.B * env.robot.motor * float(np.mean(pair))
        state[0] = np.clip(state[0], -self.reach, self.reach)
        state[1] += wanted - self.drop * state[3]
        return state

    def common(self, env):
        if env.ticks % TICKS == 0:
            self.torques = self.solve(self.now(env), self.future(env))
        return float(self.torques[0])


class Teacher:
    """Torque do MPC que sabe tudo, rumo do clássico e pernas que nivelam o corpo."""

    def __init__(self, env, share=1.0, **settings):
        self.balance, self.guide, self.share = KnowingMPC(env, **settings), Classic(env), share

    def __call__(self, env):
        torque = self.balance.common(TrueState(env)) / env.robot.motor
        servo = (float(servo_for(env.target()[5])) - MIDDLE) / HALF
        turn, level = np.clip([self.guide.steer(env) / TURN, self.level(env)], -1, 1)
        return np.array([np.clip(torque / LIMIT, -env.PEAK, env.PEAK), turn, np.clip(servo, -1, 1), level])

    def level(self, env):
        """Diferença entre os servos que deixa o corpo reto, a partir da pose e da rolagem de agora.

        Responde o ângulo final. Se a resposta fosse a ação anterior mais um incremento, o aluno aprenderia só a
        repetir a ação anterior, e o corpo ficaria torto.
        """
        now = (env.command[0] - env.command[1]) / 2
        middle = float(np.mean(env.command))
        slope = (length_for(middle + 0.05) - length_for(middle - 0.05)) / 0.10  # m de perna por rad de servo
        return (now + self.share * env.truth[2] * track / (2 * abs(slope))) / HALF
