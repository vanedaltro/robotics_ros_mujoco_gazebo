"""Ensina a rede única a lidar com atrito seco, bateria, atraso e motores desiguais (sim/real_env.py).

python -m sim.real_train 0     # o número é a semente; parte de corpo_imu_pernas_0

O professor conhece os defeitos de cada robô e responde o torque comum. Giro e pernas são os da rede anterior, que já
sabia fazer isso: assim ela não esquece as aulas dos cadernos 25 e 26.
"""

import sys

import numpy as np
import torch
from stable_baselines3 import PPO

from .body_env import LIMIT
from .drive import MOTOR, SOFT
from .imu_lateral import LEGS, MORE_RAMPS, rehearse, winnable
from .imu_teacher import Teacher
from .imu_train import WORKERS, new_model, teach
from .real_env import RealEnv, RealTerrainEnv
from .rl_train import FOLDER

NAME, BLOCK = "corpo_imu_forte_{}", 140  # "forte": já com os picos de torque de sim/real_env.py
STRONG = 0.5, ("rampa", "lombada", "lombada", "lateral")


class RealTeacher(Teacher):
    """Mais suave que o do caderno 22: firme demais, ele cai na lombada. Soma o que o firmware deixou de compensar."""

    def __init__(self, env):
        super().__init__(env, distance=0.0125, effort=0.005, reach=0.04)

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
    return rehearse(job, RealEnv(), RealTerrainEnv())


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
