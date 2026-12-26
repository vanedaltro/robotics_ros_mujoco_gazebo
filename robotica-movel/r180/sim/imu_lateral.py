"""Aulas cirúrgicas dos cadernos 25 a 27: cada uma corrige um comando, em um momento só.

python -m sim.imu_lateral 0           # caderno 25: o torque das rodas; o número é a semente
python -m sim.imu_lateral 0 pernas    # caderno 26: as pernas; parte de corpo_imu_lateral_0
python -m sim.imu_lateral 0 parado    # caderno 27: o torque com o robô parado; parte de corpo_imu_pernas_0
python -m sim.imu_lateral 0 limpo     # caderno 27: junta corpo_imu_pernas_0 andando e corpo_imu_parado_0 parada

No resto do tempo quem dá a resposta é uma rede anterior: a do caderno 23 nas duas primeiras aulas, a do 26 nas
outras. É assim que o aluno não esquece o que ela sabia.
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
SIDES = 0.5, ("lateral",)  # parte dos ensaios com uma cena forte, e quais
FEW_SIDES = 0.25, ("lateral",)  # na aula do robô parado, o empurrão só aparece para não ser esquecido
STEEP = 0.5, ("rampa", "rampa", "lateral")  # sem isto, só 1 ensaio em 80 era uma rampa acima de 13°
MORE_RAMPS = ("rampa", "rampa", "rampa", "lombada", "lombada", "lombada", "queda", "meia rampa", "meia rampa",
              "desigual", "inclinado")  # o que a primeira aula fez esquecer


def lesson(rng, duration, kinds=NEW_SCENES, strong=SIDES):
    """Uma parte são cenas fortes, o resto são as cenas de kinds. Devolve (tem terreno, opções)."""
    share, hard = strong
    if rng.random() >= share:
        return scenario(rng, duration, kinds)
    kind = hard[rng.integers(len(hard))] if len(hard) > 1 else hard[0]
    scene = draw_terrain(rng, rng.uniform(0.6, 1.3), kind)
    scene = replace(scene, size=float(np.copysign(rng.uniform(0.6, 1.3) * HARDEST[kind], scene.size)))
    return True, dict(scene=scene, plan=crossing(*rng.uniform(SHORT, LONG, 2)))


def just_pushed(env, after=AFTER):
    """Só o ambiente com terreno tem cena, e só a cena lateral tem empurrão de lado."""
    scene = getattr(env, "scene", None)
    return bool(scene and scene.kind == "lateral" and 0 <= env.ticks * period - scene.push_at < after)


def standing(env):
    """O pedido é ficar parado: nem andar, nem girar."""
    return not np.any(env.target()[3:5])


class Torque:
    """Depois do empurrão, o torque comum das rodas é o do professor."""

    strong = SIDES

    def __init__(self, env, _):
        self.env, self.teacher = env, Teacher(env)

    def __call__(self, obs, answer):
        if just_pushed(self.env):
            answer[0] = self.teacher(self.env)[0]
        return answer


class Legs:
    """Depois do empurrão, responde a rede da primeira aula, com as pernas opostas paradas por HOLD segundos."""

    strong = SIDES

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


class Standing:
    """Com o robô parado, o torque comum é o do professor, que sabe quanto a gravidade puxa na rampa."""

    strong = FEW_SIDES

    def __init__(self, env, _):
        self.env, self.teacher = env, Teacher(env)

    def __call__(self, obs, answer):
        if standing(self.env):
            answer[0] = self.teacher(self.env)[0]
        return answer


class Clean:
    """Parado, responde a rede da aula anterior. As respostas dela não têm o ruído que o professor vê e o aluno não.

    Esse ruído atrapalhava o ajuste, e a rede mudava também andando, onde não havia nada a corrigir.
    """

    strong = STEEP

    def __init__(self, env, expert):
        self.env, self.expert = env, expert

    def __call__(self, obs, answer):
        return self.expert.predict(obs, deterministic=True)[0].copy() if standing(self.env) else answer


def show(job):
    return rehearse(job, StudentEnv(), StudentTerrainEnv())


def rehearse(job, flat, rough, draw=lesson):
    """Como em imu_train, mas a resposta é a de uma rede anterior, corrigida só no momento da aula.

    draw sorteia a cena de cada ensaio.
    """
    trials, student, (correction, before, expert, kinds) = job
    torch.set_num_threads(1)
    student, before, expert = (PPO.load(path, device="cpu") for path in (student, before, expert))
    seen, answers, lost = [], [], []
    for seed, noise in trials:
        terrain, options = draw(np.random.default_rng(seed), flat.duration, kinds, correction.strong)
        env, rng = rough if terrain else flat, np.random.default_rng((seed, noise))
        obs, _ = env.reset(seed=seed + noise, options=options)
        correct, done, leads = correction(env, expert), False, rng.choice(LEADS)
        while not done:
            answer = correct(obs, before.predict(obs, deterministic=True)[0].copy())
            seen.append(obs.astype(np.float16))
            answers.append(answer)
            action = answer if rng.random() < leads else student.predict(obs, deterministic=True)[0]
            obs, _, fell, late, _ = env.step(action + rng.normal(0, SHAKE))
            done = fell or late
        if fell:
            lost.append(seed)
    return np.array(seen), np.array(answers, np.float16), lost


def winnable(lost, falls):
    """Volta quem caiu em parte das tentativas. Quem caiu em todas não tem saída, e quem passou em todas aprendeu."""
    again = [seed for seed in lost if 0 < falls[seed] < REPEATS]
    return again + [seed for seed in falls if seed not in lost]


LATERAL, LEGS, STANDING, CLEAN = (f"corpo_imu_{name}_{{}}" for name in ("lateral", "pernas", "parado", "limpo"))
# aula: (rede de onde parte, rede nova, primeira semente das cenas, correção, quem responde no resto do tempo,
#        quem a correção consulta, outras cenas)
LESSONS = {
    "": (START, LATERAL, 80, Torque, START, START, NEW_SCENES),
    "pernas": (LATERAL, LEGS, 90, Legs, START, LATERAL, MORE_RAMPS),
    "parado": (LEGS, STANDING, 100, Standing, LEGS, LEGS, MORE_RAMPS),
    "limpo": (LEGS, CLEAN, 120, Clean, LEGS, STANDING, MORE_RAMPS)}


def main():
    seed = int(sys.argv[1])
    start, name, block, correction, before, expert, kinds = LESSONS["".join(sys.argv[2:])]
    start, name, before, expert = (FOLDER / path.format(seed) for path in (start, name, before, expert))
    torch.manual_seed(seed)
    torch.set_num_threads(WORKERS)
    model = new_model(seed)
    model.policy.load_state_dict(PPO.load(start, device="cpu").policy.state_dict())
    teach(model, name, 10_000_000 * (seed + block), show, (correction, before, expert, kinds), start, winnable,
          rounds=8, rates=(3e-4, 3e-4))


if __name__ == "__main__":
    main()
