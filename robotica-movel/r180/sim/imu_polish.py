"""Continua com PPO a rede que imitou o professor, em cenas difíceis (caderno 22).

A imitação ensina a copiar respostas. O PPO ensina a não cair, mesmo onde a cópia ainda erra.

python -m sim.imu_polish 0      # o número é a semente; parte de corpo_imu_reforco_0
"""

import json
import sys
from concurrent.futures import ProcessPoolExecutor

import gymnasium
import numpy as np
import torch
from stable_baselines3 import PPO
from stable_baselines3.common.vec_env import VecNormalize

from .body_bench import evaluate
from .body_train import monitored
from .group_env import GroupVecEnv
from .imu_env import StudentEnv, StudentTerrainEnv
from .imu_train import HARD, scenario
from .rl_train import FOLDER, VALIDATION, learn
from .single_train import warm_up

STEPS, EVERY, WORKERS, EACH = 3_000_000, 500_000, 3, 8
NOISE = (-3.0, -3.0, -3.5, -3.5)  # exploração de 5% e 3%, perto do ruído usado na imitação
AGAIN, MEMORY = 0.3, 50  # chance de repetir uma cena perdida, e quantas cada ambiente guarda
CHOICE = range(VALIDATION + 900, VALIDATION + 940)  # robôs que só servem para escolher a versão
EXAMS = ((1.3, "rampa"), (1.3, "lombada"), (1.0, None), (1.5, None))


class HardEnv(gymnasium.Env):
    """Junta o plano e os terrenos num ambiente só e repete as cenas em que o robô caiu."""

    def __init__(self):
        self.flat, self.rough = StudentEnv(), StudentTerrainEnv()
        self.observation_space, self.action_space = self.flat.observation_space, self.flat.action_space
        self.lost = []

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        fresh = not self.lost or self.np_random.random() >= AGAIN
        self.scene = int(self.np_random.integers(2**31)) if fresh else int(self.np_random.choice(self.lost))
        terrain, options = scenario(np.random.default_rng(self.scene), self.flat.duration, HARD)
        self.env = self.rough if terrain else self.flat
        return self.env.reset(seed=int(self.np_random.integers(2**31)), options=options)

    def step(self, action):
        result = self.env.step(action)
        if result[2] and self.scene not in self.lost:
            self.lost = [*self.lost, self.scene][-MEMORY:]
        return result


def new_model(env, seed, **changes):
    settings = dict(
        gamma=0.995, gae_lambda=0.98, learning_rate=lambda left: 5e-5 * max(left, 0.1), n_steps=2048,
        batch_size=4096, n_epochs=5, target_kl=0.01,
        policy_kwargs=dict(net_arch=[256, 256], activation_fn=torch.nn.ELU))
    return PPO("MlpPolicy", env, seed=seed, device="cpu", **{**settings, **changes})


def improve(seed, start, stages, steps=STEPS):
    torch.set_num_threads(1)
    env = GroupVecEnv([monitored(HardEnv)] * EACH, WORKERS)
    model = new_model(VecNormalize(env, norm_obs=False, norm_reward=True, gamma=0.995), seed)
    ready = PPO.load(start, device="cpu").policy.state_dict()
    model.policy.load_state_dict({k: v for k, v in ready.items() if "value" not in k}, strict=False)
    model.policy.log_std.data[:] = torch.tensor(NOISE)
    warm_up(model)
    return learn(model, model.env, steps, stages)


def score(name):
    """Nota média em rampa e lombada além da faixa, no plano normal e no robô muito diferente."""
    return float(np.mean([run["reward"] for amount, kind in EXAMS for run in evaluate(name, CHOICE, amount, kind)]))


def main():
    seed = int(sys.argv[1])
    first = f"corpo_imu_reforco_{seed}"
    stages = {at: FOLDER / f"corpo_imu_ppo_{seed}_{at // 1000}k" for at in range(EVERY, STEPS + 1, EVERY)}
    model, points = improve(seed, FOLDER / first, {at: path for at, path in stages.items() if at < STEPS})
    model.save(stages[STEPS])
    names = [first, *(path.name for path in stages.values())]
    with ProcessPoolExecutor(WORKERS) as pool:
        scores = dict(zip(names, pool.map(score, names)))
    best = max(scores, key=scores.get)
    PPO.load(FOLDER / best, device="cpu").save(FOLDER / f"corpo_imu_ppo_{seed}")
    (FOLDER / f"corpo_imu_ppo_{seed}.json").write_text(json.dumps(dict(curva=points, escolha=best, notas=scores)))
    for name in names[1:]:
        (FOLDER / f"{name}.zip").unlink()
    print(best, scores, flush=True)


if __name__ == "__main__":
    main()
