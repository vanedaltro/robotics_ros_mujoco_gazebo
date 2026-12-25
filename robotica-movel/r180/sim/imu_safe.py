"""PPO do caderno 24: cair custa caro, cada atualização vê muitas quedas e só se repete o que tem saída.

python -m sim.imu_safe 0         # o número é a semente; parte de corpo_imu_cenas_0
"""

import json
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import torch
from stable_baselines3 import PPO
from stable_baselines3.common.vec_env import VecNormalize

from .body_bench import evaluate
from .body_train import monitored
from .group_env import GroupVecEnv
from .imu_polish import NOISE, HardEnv, new_model
from .imu_train import NEW_SCENES, scenario
from .rl_train import FOLDER, VALIDATION, learn
from .single_train import warm_up

FALL_COST = 1000.0  # antes 50: a nota pagava 8% de quedas por 14 mm de precisão
TRIES, AGAIN = 3, 0.3  # uma cena perdida três vezes deve ser impossível e sai da lista
STEPS, EVERY, WORKERS, EACH = 9_000_000, 1_500_000, 3, 8
ROLLOUT = 8192  # passos por ambiente em cada atualização, antes 2048
CHOICE = range(VALIDATION + 2000, VALIDATION + 2060)  # robôs que só servem para escolher a versão
EXAMS = ((1.2, "rampa"), (1.2, "lombada"), (1.2, "queda"), (1.2, "meia rampa"), (1.0, None), (1.5, None))


class SafeEnv(HardEnv):
    """O HardEnv com queda cara, as cenas novas e uma lista de repetição que esquece o que não tem saída."""

    def __init__(self):
        super().__init__()
        self.flat.FALL_COST = self.rough.FALL_COST = FALL_COST
        self.losses = Counter()

    def reset(self, *, seed=None, options=None):
        if seed is not None:
            self._np_random = np.random.default_rng(seed)
        open_scenes = [scene for scene, times in self.losses.items() if times < TRIES]
        fresh = not open_scenes or self.np_random.random() >= AGAIN
        self.scene = int(self.np_random.integers(2**31) if fresh else self.np_random.choice(open_scenes))
        terrain, options = self.draw(np.random.default_rng(self.scene))
        self.env = self.rough if terrain else self.flat
        return self.env.reset(seed=int(self.np_random.integers(2**31)), options=options)

    def draw(self, rng):
        return scenario(rng, self.flat.duration, NEW_SCENES)

    def step(self, action):
        result = self.env.step(action)
        _, _, fell, late, _ = result
        if fell:
            self.losses[self.scene] += 1
        elif late:
            self.losses.pop(self.scene, None)
        return result


def improve(seed, start, stages, steps=STEPS, rollout=ROLLOUT):
    torch.set_num_threads(1)
    env = GroupVecEnv([monitored(SafeEnv)] * EACH, WORKERS)
    env = VecNormalize(env, norm_obs=False, norm_reward=True, gamma=0.995, clip_reward=100)
    model = new_model(env, seed, n_steps=rollout, gae_lambda=0.95)
    ready = PPO.load(start, device="cpu").policy.state_dict()
    model.policy.load_state_dict({k: v for k, v in ready.items() if "value" not in k}, strict=False)
    model.policy.log_std.data[:] = torch.tensor(NOISE)
    warm_up(model)
    return learn(model, model.env, steps, stages)


def score(name):
    """A mesma troca do treino: a nota de sempre, com a queda no preço novo."""
    runs = [run for amount, kind in EXAMS for run in evaluate(name, CHOICE, amount, kind)]
    return float(np.mean([run["reward"] - (FALL_COST - 50) * run["fell"] for run in runs]))


def main():
    seed = int(sys.argv[1])
    final, first = f"corpo_imu_seguro_{seed}", f"corpo_imu_cenas_{seed}"
    stages = {at: FOLDER / f"{final}_{at // 1000}k" for at in range(EVERY, STEPS + 1, EVERY)}
    model, points = improve(seed, FOLDER / first, {at: path for at, path in stages.items() if at < STEPS})
    model.save(stages[STEPS])
    names = [first, *(path.name for path in stages.values())]
    with ProcessPoolExecutor(WORKERS) as pool:
        scores = dict(zip(names, pool.map(score, names)))
    best = max(scores, key=scores.get)
    PPO.load(FOLDER / best, device="cpu").save(FOLDER / final)
    (FOLDER / f"{final}.json").write_text(json.dumps(dict(curva=points, escolha=best, notas=scores)))
    for name in names[1:]:
        (FOLDER / f"{name}.zip").unlink()
    print(best, scores, flush=True)


if __name__ == "__main__":
    main()
