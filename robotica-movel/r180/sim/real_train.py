"""Ensina a rede única a lidar com atrito seco, bateria, atraso e motores desiguais (sim/real_env.py).

python -m sim.real_train 0     # o número é a semente; parte de corpo_imu_pernas_0

O professor conhece os defeitos de cada robô e responde o torque comum. Giro e pernas são os da rede anterior, que já
sabia fazer isso: assim ela não esquece as aulas dos cadernos 25 e 26.

Um quarto dos ensaios tem robôs muito diferentes do normal. Sem isso eles eram cerca de 3% do treino, e era neles que a
rede caía mais que o LQR. Metade tem terreno grande: na prova final a rede perdeu do LQR no degrau, e um degrau perto do
tamanho da prova era 0,2% do treino.
"""

import sys
from math import cos

import numpy as np
import torch
from stable_baselines3 import PPO

from .body_env import LIMIT, Schedule, draw_body, draw_plan
from .drive import MOTOR, SOFT
from .imu_lateral import LEGS, MORE_RAMPS, lesson, rehearse, winnable
from .imu_teacher import KnowingMPC, Teacher
from .imu_train import WORKERS, new_model, teach
from .legs import length_for
from .real_env import RealEnv, RealTerrainEnv
from .rl_train import FOLDER

NAME, BLOCK = "corpo_imu_degrau_{}", 163
# parte dos ensaios com terreno grande, e quais
STRONG = 0.75, ("rampa", "rampa", "lombada", "lombada", "queda", "queda", "meia rampa", "lateral")
DIFFERENT, RANGE = 0.25, (1.2, 1.7)  # parte dos ensaios com robôs muito diferentes, e quanto (1 é o normal)


def varied(rng, duration, kinds=MORE_RAMPS, strong=STRONG):
    """O sorteio de lesson, com uma parte dos ensaios no plano e robôs muito diferentes do normal."""
    if rng.random() >= DIFFERENT:
        return lesson(rng, duration, kinds, strong)
    return False, dict(robot=draw_body(rng, rng.uniform(*RANGE)), plan=draw_plan(rng, duration))


class KnowingLQR(KnowingMPC):
    """LQR com o estado verdadeiro, previsto para quando o torque chega às rodas.

    O MPC do caderno 22 era mais preciso, mas caía três vezes mais que o LQR no degrau e na lateral.
    """

    def __init__(self, env, distance=0.02, effort=0.0035, lever=0.03):
        super().__init__(env, drop=0.0, reach=np.inf)
        self.schedule, self.lever = Schedule(env.design, distance, effort), lever

    def common(self, env):
        length = float(np.mean(length_for(env.command)))
        state = self.now(env)
        # now traz a velocidade do quadril. O LQR usa o erro da velocidade de um ponto lever metros acima do eixo
        state[1] -= env.target()[3] * cos(env.error[2]) + (length - self.lever) * state[3]
        return float(-self.schedule(length)[0] @ state)


class RealTeacher(Teacher):
    """O LQR que conhece o robô, mais o que o firmware deixou de compensar."""

    def __init__(self, env):
        super().__init__(env)
        self.balance = KnowingLQR(env)

    def __call__(self, env):
        action, defects = super().__call__(env), env.defects
        torque, rate = LIMIT * action[0], float(np.mean(env.data.qvel[env.wheel_dof]))
        missing = (defects.friction / env.robot.motor - defects.known) * np.tanh(torque / SOFT)
        missing += MOTOR.back_emf_damping * rate * (1 - defects.battery) / defects.battery
        action[0] = np.clip((torque + missing) / LIMIT, -env.PEAK, env.PEAK)
        return action


class Torque:
    """O torque comum é sempre o do professor."""

    strong = STRONG

    def __init__(self, env, _):
        self.env, self.teacher = env, RealTeacher(env)

    def __call__(self, obs, answer):
        answer[0] = self.teacher(self.env)[0]
        return answer


def show(job):
    return rehearse(job, RealEnv(), RealTerrainEnv(), varied)


def main():
    seed = int(sys.argv[1])
    before, name = FOLDER / LEGS.format(seed), FOLDER / NAME.format(seed)
    torch.manual_seed(seed)
    torch.set_num_threads(WORKERS)
    model = new_model(seed, RealEnv())
    model.policy.load_state_dict(PPO.load(before, device="cpu").policy.state_dict())
    teach(model, name, 10_000_000 * (seed + BLOCK), show, (Torque, before, before, MORE_RAMPS), before, winnable,
          rounds=8, rates=(3e-4, 3e-4))


if __name__ == "__main__":
    main()
