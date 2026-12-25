"""Treina a rede única do caderno 22 imitando o professor que conhece o robô (DAgger).

python -m sim.imu_train 0            # o número é a semente
python -m sim.imu_train 0 reforco    # depois: mais rampas e lombadas, e repete os ensaios perdidos
python -m sim.imu_train 0 cenas      # caderno 24: continua do reforço, com a queda de um degrau e a meia rampa
"""

import sys
import time
from collections import Counter
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import torch
from stable_baselines3 import PPO

from .body_env import OFFSET, draw_body, draw_plan
from .body_terrain import crossing, draw_terrain
from .imu_env import StudentEnv, StudentTerrainEnv
from .imu_teacher import Teacher
from .legs import LONG, SHORT
from .rl_train import FOLDER

ROUNDS, EPISODES, PARTS, WORKERS = 10, 480, 16, 4
SHAKE = (0.04, 0.04, 0.02, 0.02)  # ruído nas ações, para o professor mostrar como se recuperar
WEIGHT = torch.tensor([9.0, 4.0, 1.0, 1.0])  # o equilíbrio é o que mais importa imitar
LEADS = (0, 0, 0.5, 1)  # parte das decisões que fica com o professor em cada ensaio
REPEATS, MEMORY = 4, 60  # vezes que cada ensaio perdido volta, e quantos deles voltam por volta
HARD = ("rampa", "rampa", "rampa", "lombada", "lombada", "lateral", "desigual", "inclinado")  # sorteio do reforço
NEW_SCENES = ("rampa", "rampa", "lombada", "queda", "queda", "meia rampa", "meia rampa",
              "lateral", "desigual", "inclinado")
STAGES = {  # etapa: (rede de onde parte, primeira semente das cenas, sorteio dos terrenos)
    "": (None, 20, None), "reforco": ("corpo_imu", 40, HARD), "cenas": ("corpo_imu_reforco", 60, NEW_SCENES)}


def new_model(seed, env=None):
    """Só a rede da política interessa aqui. O PPO dá o formato que os outros cadernos já leem."""
    return PPO("MlpPolicy", env or StudentEnv(), seed=seed, device="cpu", n_steps=1024, batch_size=1024,
               policy_kwargs=dict(net_arch=[256, 256], activation_fn=torch.nn.ELU))


def scenario(rng, duration, kinds=None):
    """Pedidos no plano e travessias, da faixa fácil até além do normal. Com kinds, mais travessias e mais difíceis."""
    if rng.random() < (0.6 if kinds else 0.4):
        low, kind = (0.6, kinds[rng.integers(len(kinds))]) if kinds else (0.2, None)
        scene = draw_terrain(rng, rng.uniform(low, 1.3), kind)
        return True, dict(scene=scene, plan=crossing(*rng.uniform(SHORT, LONG, 2)))
    amount, path = rng.uniform(0.2, 1.6), draw_plan(rng, duration)
    path[:, :2] += amount * rng.uniform(-OFFSET, OFFSET, 2)
    return False, dict(robot=draw_body(rng, amount), plan=path)


def show(job):
    """Mistura quem dirige, professor ou aluno, e guarda sempre a resposta do professor.

    Cada ensaio é um par: a semente da cena e a do ruído. Repetir a cena com outro ruído não repete os dados.
    """
    trials, student, kinds = job
    torch.set_num_threads(1)
    flat, rough = StudentEnv(), StudentTerrainEnv()
    student = student and PPO.load(student, device="cpu")
    seen, answers, lost = [], [], []
    for seed, noise in trials:
        terrain, options = scenario(np.random.default_rng(seed), flat.duration, kinds)
        env, rng = rough if terrain else flat, np.random.default_rng((seed, noise))
        obs, _ = env.reset(seed=seed + noise, options=options)
        teacher, done = Teacher(env), False
        leads = rng.choice(LEADS) if student else 1
        while not done:
            answer = teacher(env)
            seen.append(obs.astype(np.float16))
            answers.append(answer)
            action = answer if rng.random() < leads else student.predict(obs, deterministic=True)[0]
            obs, _, fell, late, _ = env.step(np.clip(action + rng.normal(0, SHAKE), -1, 1))
            done = fell or late
        if fell and leads < 1:
            lost.append(seed)
    return np.array(seen), np.array(answers, np.float16), lost


def fit(model, seen, answers, epochs, rate):
    actor = [w for name, w in model.policy.named_parameters() if "value" not in name and "log_std" not in name]
    optimizer = torch.optim.Adam(actor, rate)
    schedule = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, epochs)
    for _ in range(epochs):
        for part in torch.randperm(len(seen)).split(4096):
            guess = model.policy.get_distribution(seen[part].float()).distribution.mean
            loss = (WEIGHT * (guess - answers[part].float()) ** 2).mean()
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
        schedule.step()
    return float(loss.detach()) ** 0.5


def trials_for(turn, first, lost):
    """Cenas novas, mais as perdidas nas voltas anteriores com outro ruído."""
    again = lost[-MEMORY:]
    fresh = [(first + i, 0) for i in range(EPISODES)]
    return fresh + [(seed, 1000 * turn + i) for seed in again for i in range(1, REPEATS + 1)]


def keep_all(lost, falls):
    """Uma cena perdida fica na lista até o fim."""
    return lost + [seed for seed in falls if seed not in lost]


def teach(model, path, first, show, extra, ready=None, review=None, rounds=ROUNDS, rates=(1e-3, 7e-4)):
    """Voltas de DAgger. show recebe (ensaios, rede atual, extra), e review decide quais cenas perdidas voltam."""
    data, lost = [], []
    with ProcessPoolExecutor(WORKERS) as pool:
        for turn in range(rounds):
            started, last = time.time(), turn == rounds - 1
            trials = trials_for(turn, first + 100_000 * turn, lost if review else [])
            student = path if turn else ready
            shows = list(pool.map(show, [(trials[i::PARTS], student, extra) for i in range(PARTS)]))
            data += [(seen, answers) for seen, answers, _ in shows]
            falls = Counter(seed for *_, seeds in shows for seed in seeds)
            lost = review(lost, falls) if review else lost
            seen, answers = (torch.tensor(np.concatenate(part)) for part in zip(*data))
            error = fit(model, seen, answers, 20 if last else 5, rates[last])
            model.save(path)
            print(f"volta {turn}: {len(seen)} exemplos, erro {error:.3f}, {falls.total()} perdas em {len(trials)}, "
                  f"{time.time() - started:.0f} s", flush=True)


def main():
    seed, stage = int(sys.argv[1]), "".join(sys.argv[2:])
    before, block, kinds = STAGES[stage]
    torch.manual_seed(seed)
    torch.set_num_threads(WORKERS)
    model, path = new_model(seed), FOLDER / f"corpo_imu{stage and '_' + stage}_{seed}"
    ready = before and FOLDER / f"{before}_{seed}"  # as etapas seguintes continuam da rede já treinada
    if ready:
        model.policy.load_state_dict(PPO.load(ready, device="cpu").policy.state_dict())
    teach(model, path, 10_000_000 * (seed + block), show, kinds, ready, keep_all if kinds else None)


if __name__ == "__main__":
    main()
