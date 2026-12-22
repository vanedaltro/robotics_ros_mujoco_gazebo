"""Treina a rede única do caderno 21: imita o professor, melhora com PPO e fica com a melhor versão.

python -m sim.single_train 0      # o número é a semente
"""

import json
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import torch
from stable_baselines3 import PPO
from stable_baselines3.common.vec_env import VecNormalize

from .body_bench import evaluate
from .body_train import monitored
from .group_env import GroupVecEnv
from .rl_train import FOLDER, VALIDATION, learn
from .single_env import SingleCurriculumEnv, SingleEnv, Teacher

STEPS, EVERY = 3_000_000, 250_000
ROUNDS, EPISODES, WORKERS = 12, 25, 4  # cada volta soma EPISODES ensaios por processo
SHAKE = (0.08, 0.08, 0.03, 0.03)  # ruído nas ações, para o professor mostrar como se recuperar
WEIGHT = torch.tensor([9.0, 4.0, 1.0, 1.0])  # o equilíbrio é o que mais importa imitar
NOISE = (-2.3, -2.3, -2.5, -2.5)  # exploração pequena: a rede já sabe o básico
CHOICE = range(VALIDATION + 100, VALIDATION + 140)  # robôs que só servem para escolher a versão


def new_model(env, seed):
    """24 robôs e 2048 decisões cada: cerca de 50 ensaios por atualização, para o ruído não mandar."""
    return PPO(
        "MlpPolicy", env, seed=seed, device="cpu", gamma=0.995, gae_lambda=0.99,
        learning_rate=lambda left: 5e-5 * max(left, 0.1), n_steps=2048, batch_size=4096, n_epochs=5, target_kl=0.01,
        policy_kwargs=dict(net_arch=[256, 256], activation_fn=torch.nn.ELU),
    )


def show(job):
    """Mistura quem dirige, professor ou aluno, e guarda sempre a resposta do professor (DAgger)."""
    seeds, student = job
    torch.set_num_threads(1)
    env, network = SingleEnv(), PPO.load(FOLDER / "corpo_0", device="cpu")
    student = student and PPO.load(student, device="cpu")
    seen, answers = [], []
    for seed in seeds:
        rng = np.random.default_rng(seed)
        env.amount = rng.uniform(0.2, 1.5)
        obs, _ = env.reset(seed=seed)
        teacher, done = Teacher(env, network), False
        while not done:
            answer = np.clip(teacher(env), -1, 1)
            seen.append(obs)
            answers.append(answer)
            leads = student is None or rng.random() < 0.3
            action = answer if leads else student.predict(obs, deterministic=True)[0]
            obs, _, fell, late, _ = env.step(np.clip(action + rng.normal(0, SHAKE), -1, 1))
            done = fell or late
    return np.array(seen), np.array(answers, np.float32)


def fit(model, seen, answers, epochs):
    actor = [w for name, w in model.policy.named_parameters() if "value" not in name and "log_std" not in name]
    optimizer = torch.optim.Adam(actor, 1e-3)
    schedule = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, epochs)
    for _ in range(epochs):
        for part in torch.randperm(len(seen)).split(2048):
            guess = model.policy.get_distribution(seen[part]).distribution.mean
            loss = (WEIGHT * (guess - answers[part]) ** 2).mean()
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
        schedule.step()


def imitate(seed, path):
    torch.manual_seed(seed)
    model, data = new_model(SingleEnv(), seed), []
    first = 2_000_000 * (seed + 3)
    with ProcessPoolExecutor(WORKERS) as pool:
        for turn in range(ROUNDS):
            starts = [first + 1000 * turn + EPISODES * i for i in range(WORKERS)]
            data += pool.map(show, [(range(s, s + EPISODES), path if turn else None) for s in starts])
            seen, answers = (torch.tensor(np.concatenate(part)) for part in zip(*data))
            fit(model, seen, answers, 10 if turn < ROUNDS - 1 else 40)
            model.save(path)


def improve(seed, start, stages):
    torch.set_num_threads(1)
    env = GroupVecEnv([monitored(SingleCurriculumEnv)] * 8, 3)
    model = new_model(VecNormalize(env, norm_obs=False, norm_reward=True, gamma=0.995), seed)
    model.policy.load_state_dict(PPO.load(start, device="cpu").policy.state_dict())
    model.policy.log_std.data[:] = torch.tensor(NOISE)
    warm_up(model)
    return learn(model, model.env, STEPS, stages)


def warm_up(model, steps=300_000):
    """Primeiro só o crítico aprende. Um crítico cru estragaria o que a rede imitou."""
    actor = [w for name, w in model.policy.named_parameters() if "value" not in name]
    limit, schedule = model.target_kl, model.lr_schedule
    model.target_kl, model.lr_schedule = None, lambda _: 1e-3
    for weight in actor:
        weight.requires_grad = False
    model.learn(steps)
    for weight in actor:
        weight.requires_grad = True
    model.target_kl, model.lr_schedule = limit, schedule


def score(name):
    """Média da nota na faixa normal e 50% além dela."""
    return float(np.mean([run["reward"] for amount in (1.0, 1.5) for run in evaluate(name, CHOICE, amount=amount)]))


def main():
    seed = int(sys.argv[1])
    first = f"corpo_imita_{seed}"
    stages = {at: FOLDER / "etapas" / f"corpo_final_{seed}_{at // 1000}k" for at in range(EVERY, STEPS, EVERY)}
    imitate(seed, FOLDER / first)
    _, points = improve(seed, FOLDER / first, dict(stages))
    names = [first, *(f"etapas/{path.name}" for path in stages.values())]
    with ProcessPoolExecutor(WORKERS) as pool:
        scores = dict(zip(names, pool.map(score, names)))
    best = max(scores, key=scores.get)
    PPO.load(FOLDER / best, device="cpu").save(FOLDER / f"corpo_final_{seed}")
    (FOLDER / f"corpo_final_{seed}.json").write_text(json.dumps(dict(curva=points, escolha=best, notas=scores)))
    for path in stages.values():
        path.with_name(path.name + ".zip").unlink()


if __name__ == "__main__":
    main()
