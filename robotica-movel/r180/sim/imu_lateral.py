"""Aulas cirúrgicas dos cadernos 25 e 26: corrigem um comando logo depois do empurrão lateral.

python -m sim.imu_lateral 0           # caderno 25: o torque das rodas; o número é a semente
python -m sim.imu_lateral 0 pernas    # caderno 26: as pernas; parte de corpo_imu_lateral_0

No resto do tempo quem dá a resposta é a rede do caderno 23. É assim que o aluno não esquece o que ela sabia.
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
AFTER = 1.5  # s depois do empurrão em que a resposta muda; as quedas acontecem até 1 s
HOLD = 0.5  # s com as pernas opostas paradas: nivelar o corpo no susto ajuda a tombar
SIDE = 0.5  # parte dos ensaios com empurrão lateral forte
MORE_RAMPS = ("rampa", "rampa", "rampa", "lombada", "lombada", "lombada", "queda", "meia rampa", "meia rampa",
              "desigual", "inclinado")  # o que a primeira aula fez esquecer


def lesson(rng, duration, kinds=NEW_SCENES):
    """Metade empurrões laterais fortes, metade as cenas de kinds. Devolve (tem terreno, opções)."""
    if rng.random() >= SIDE:
        return scenario(rng, duration, kinds)
    scene = draw_terrain(rng, rng.uniform(0.6, 1.3), "lateral")
    scene = replace(scene, size=float(np.copysign(rng.uniform(0.6, 1.3) * HARDEST["lateral"], scene.size)))
    return True, dict(scene=scene, plan=crossing(*rng.uniform(SHORT, LONG, 2)))


def just_pushed(env, after=AFTER):
    """Só o ambiente com terreno tem cena, e só a cena lateral tem empurrão de lado."""
    scene = getattr(env, "scene", None)
    return bool(scene and scene.kind == "lateral" and 0 <= env.ticks * period - scene.push_at < after)


class Torque:
    """Depois do empurrão, o torque comum das rodas é o do professor."""

    def __init__(self, env, _):
        self.env, self.teacher = env, Teacher(env)

    def __call__(self, obs, answer):
        if just_pushed(self.env):
            answer[0] = self.teacher(self.env)[0]
        return answer


class Legs:
    """Depois do empurrão, responde a rede da primeira aula, com as pernas opostas paradas por HOLD segundos."""

    def __init__(self, env, expert):
        self.env, self.expert, self.held = env, expert, None

    def __call__(self, obs, answer):
        if not just_pushed(self.env):
            return answer
        answer = self.expert.predict(obs, deterministic=True)[0].copy()
        if self.held is None:
            self.held = self.env.action[3]
        if just_pushed(self.env, HOLD):
            answer[3] = self.held
        return answer


def show(job):
    """Como em imu_train, mas a resposta é a da rede do caderno 23, corrigida depois do empurrão."""
    trials, student, (correction, expert, kinds) = job
    torch.set_num_threads(1)
    flat, rough = StudentEnv(), StudentTerrainEnv()
    student, before, expert = (PPO.load(path, device="cpu") for path in (student, FOLDER / START, expert))
    seen, answers, lost = [], [], []
    for seed, noise in trials:
        terrain, options = lesson(np.random.default_rng(seed), flat.duration, kinds)
        env, rng = rough if terrain else flat, np.random.default_rng((seed, noise))
        obs, _ = env.reset(seed=seed + noise, options=options)
        correct, done, leads = correction(env, expert), False, rng.choice(LEADS)
        while not done:
            answer = correct(obs, before.predict(obs, deterministic=True)[0].copy())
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
    seed, legs = int(sys.argv[1]), "pernas" in sys.argv[2:]
    torch.manual_seed(seed)
    torch.set_num_threads(WORKERS)
    first = f"corpo_imu_lateral_{seed}"
    start, name, block = (first, f"corpo_imu_pernas_{seed}", 90) if legs else (START, first, 80)
    lessons = (Legs, FOLDER / start, MORE_RAMPS) if legs else (Torque, FOLDER / start, NEW_SCENES)
    model = new_model(seed)
    model.policy.load_state_dict(PPO.load(FOLDER / start, device="cpu").policy.state_dict())
    teach(model, FOLDER / name, 10_000_000 * (seed + block), show, lessons, FOLDER / start, winnable,
          rounds=8, rates=(3e-4, 3e-4))


if __name__ == "__main__":
    main()
