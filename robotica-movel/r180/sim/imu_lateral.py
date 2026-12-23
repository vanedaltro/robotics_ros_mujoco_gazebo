"""Aula cirúrgica do caderno 25: corrige só o torque das rodas logo depois do empurrão lateral.

python -m sim.imu_lateral 0      # o número é a semente; sempre parte de corpo_imu_ppo_1

Depois do empurrão, a rede do caderno 23 tomba para a frente ou para trás, e o professor não. No resto ela já vai
bem, então ali quem dá a resposta é a própria rede de antes. É assim que ela não esquece o que sabia.
"""

import sys
from dataclasses import replace

import numpy as np
import torch
from stable_baselines3 import PPO

from .body_terrain import HARDEST, crossing, draw_terrain
from .imu_env import StudentEnv, StudentTerrainEnv
from .imu_teacher import Teacher
from .imu_train import LEADS, NEW_SCENES, REPEATS, SHAKE, WORKERS, new_model, scenario, teach
from .legs import LONG, SHORT
from .rl_env import period
from .rl_train import FOLDER

START = "corpo_imu_ppo_1"
AFTER = 1.5  # s depois do empurrão em que o professor responde; as quedas acontecem até 1 s
SIDE = 0.5  # parte dos ensaios com empurrão lateral forte


def lesson(rng, duration):
    """Metade empurrões laterais fortes, metade as cenas do caderno 24. Devolve (tem terreno, opções)."""
    if rng.random() >= SIDE:
        return scenario(rng, duration, NEW_SCENES)
    scene = draw_terrain(rng, rng.uniform(0.6, 1.3), "lateral")
    scene = replace(scene, size=float(np.copysign(rng.uniform(0.6, 1.3) * HARDEST["lateral"], scene.size)))
    return True, dict(scene=scene, plan=crossing(*rng.uniform(SHORT, LONG, 2)))


def just_pushed(env):
    """Só o ambiente com terreno tem cena, e só a cena lateral tem empurrão de lado."""
    scene = getattr(env, "scene", None)
    return bool(scene and scene.kind == "lateral" and 0 <= env.ticks * period - scene.push_at < AFTER)


def show(job):
    """Como em imu_train, mas a resposta é a da rede de antes, com o torque do professor depois do empurrão."""
    trials, student, before = job
    torch.set_num_threads(1)
    flat, rough = StudentEnv(), StudentTerrainEnv()
    student, before = PPO.load(student, device="cpu"), PPO.load(before, device="cpu")
    seen, answers, lost = [], [], []
    for seed, noise in trials:
        terrain, options = lesson(np.random.default_rng(seed), flat.duration)
        env, rng = rough if terrain else flat, np.random.default_rng((seed, noise))
        obs, _ = env.reset(seed=seed + noise, options=options)
        teacher, done, leads = Teacher(env), False, rng.choice(LEADS)
        while not done:
            answer = before.predict(obs, deterministic=True)[0].copy()
            if just_pushed(env):
                answer[0] = teacher(env)[0]
            seen.append(obs.astype(np.float16))
            answers.append(answer)
            action = answer if rng.random() < leads else student.predict(obs, deterministic=True)[0]
            obs, _, fell, late, _ = env.step(np.clip(action + rng.normal(0, SHAKE), -1, 1))
            done = fell or late
        if fell:
            lost.append(seed)
    return np.array(seen), np.array(answers, np.float16), lost


def winnable(lost, falls):
    """Volta quem caiu em parte das tentativas. Quem caiu em todas não tem saída, e quem passou em todas aprendeu."""
    again = [seed for seed in lost if 0 < falls[seed] < REPEATS]
    return again + [seed for seed in falls if seed not in lost]


def main():
    seed = int(sys.argv[1])
    torch.manual_seed(seed)
    torch.set_num_threads(WORKERS)
    model, start = new_model(seed), FOLDER / START
    model.policy.load_state_dict(PPO.load(start, device="cpu").policy.state_dict())
    teach(model, FOLDER / f"corpo_imu_lateral_{seed}", 10_000_000 * (seed + 80), show, start, start, winnable,
          rounds=8, rates=(3e-4, 3e-4))


if __name__ == "__main__":
    main()
