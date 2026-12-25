"""PPO no robô com defeitos (sim/real_env.py), preso por uma âncora à rede de onde parte.

python -m sim.real_ppo 0      # o número é a semente; parte de corpo_imu_forte_0

Nos cadernos 23 e 24, a primeira versão do PPO já era pior que a rede inicial em cinco de seis treinos. A âncora cobra
por se afastar dela, e o preço cai ao longo do treino: primeiro a rede não estraga o que sabe, depois pode mudar.
"""

import json
import sys

import numpy as np
import torch
from stable_baselines3 import PPO
from stable_baselines3.common.policies import ActorCriticPolicy
from stable_baselines3.common.vec_env import VecNormalize

from .body_train import monitored
from .group_env import GroupVecEnv
from .imu_lateral import MORE_RAMPS, lesson
from .imu_polish import NOISE
from .imu_safe import SafeEnv
from .imu_train import new_model as plain_model
from .real_env import RealEnv, RealTerrainEnv
from .real_exam import measure
from .real_train import NAME as TAUGHT
from .real_train import STRONG
from .rl_train import FOLDER, learn
from .single_train import warm_up

NAME = "corpo_imu_forte_ppo_{}"
FALL_COST = 200.0  # além de perder o resto do ensaio, que vale até 200 com gamma 0,995
ANCHOR = 0.05  # preço de cada unidade de afastamento no começo; termina em um décimo
STEPS, EVERY, WORKERS, EACH, ROLLOUT = 6_000_000, 1_000_000, 3, 8, 4096
CHOICE, ROBOTS = 1_009_000, 60  # robôs que só servem para escolher a versão
FALL_MM = 200  # na escolha, cada queda conta como um erro deste tamanho: 1% de quedas vale 2 mm


class RealSafeEnv(SafeEnv):
    """O sorteio de cenas da imitação no robô com defeitos."""

    def __init__(self):
        super().__init__()
        self.flat, self.rough = RealEnv(), RealTerrainEnv()
        self.action_space = self.flat.action_space  # o do robô sem defeitos não tem o pico de torque
        self.flat.FALL_COST = self.rough.FALL_COST = FALL_COST

    def draw(self, rng):
        return lesson(rng, self.flat.duration, MORE_RAMPS, STRONG)


class AnchoredPolicy(ActorCriticPolicy):
    """No lugar da entropia, devolve o afastamento da rede inicial com sinal trocado.

    Assim o PPO da biblioteca, que soma ent_coef × (−entropia) ao custo, cobra pela distância sem outra mudança. Com o
    mesmo ruído nas duas redes, esta é a divergência KL entre elas.
    """

    start = ()  # numa tupla, a rede inicial fica fora dos pesos salvos

    def anchor(self):
        frozen = plain_model(0, RealEnv()).policy
        frozen.load_state_dict(self.state_dict())
        self.start = (frozen,)

    def distance(self, obs):
        now = self.get_distribution(obs).distribution
        with torch.no_grad():
            before = self.start[0].get_distribution(obs).distribution.mean
        return (((now.mean - before) / now.stddev) ** 2).sum(dim=1) / 2

    def evaluate_actions(self, obs, actions):
        values, log_prob, entropy = super().evaluate_actions(obs, actions)
        return values, log_prob, -self.distance(obs) if self.start else entropy


class AnchoredPPO(PPO):
    def train(self):
        self.ent_coef = ANCHOR * max(self._current_progress_remaining, 0.1)
        super().train()


def new_model(env, seed, start, rollout=ROLLOUT):
    model = AnchoredPPO(
        AnchoredPolicy, env, seed=seed, device="cpu", gamma=0.995, gae_lambda=0.95, n_steps=rollout, batch_size=4096,
        n_epochs=5, target_kl=0.01, learning_rate=lambda left: 5e-5 * max(left, 0.1),
        policy_kwargs=dict(net_arch=[256, 256], activation_fn=torch.nn.ELU))
    ready = PPO.load(start, device="cpu").policy.state_dict()
    model.policy.load_state_dict({k: v for k, v in ready.items() if "value" not in k}, strict=False)
    model.policy.log_std.data[:] = torch.tensor(NOISE)
    model.policy.anchor()
    return model


def improve(seed, start, stages, steps=STEPS, rollout=ROLLOUT, warm=300_000):
    torch.set_num_threads(1)
    env = GroupVecEnv([monitored(RealSafeEnv)] * EACH, WORKERS)
    env = VecNormalize(env, norm_obs=False, norm_reward=True, gamma=0.995, clip_reward=100)
    model = new_model(env, seed, start, rollout)
    warm_up(model, warm)
    model.policy.log_std.requires_grad = False  # com o ruído fixo, só o afastamento conta no preço
    return learn(model, model.env, steps, stages)


def save_plain(policy, path):
    """Grava no formato das outras redes, sem a âncora."""
    model = plain_model(0, RealEnv())
    model.policy.load_state_dict(policy.state_dict())
    model.save(path)


def grade(scenes):
    """Erro médio em mm sobre todas as cenas, com a queda no preço de FALL_MM. Menor é melhor."""
    return float(np.mean([FALL_MM if fell else gap for runs in scenes.values() for fell, gap in runs]))


def main():
    seed = int(sys.argv[1])
    final, first = NAME.format(seed), TAUGHT.format(seed)
    stages = {at: FOLDER / f"{final}_{at // 1000}k" for at in range(EVERY, STEPS + 1, EVERY)}
    model, points = improve(seed, FOLDER / first, {at: path for at, path in stages.items() if at < STEPS})
    model.save(stages[STEPS])
    names = [first, *(path.name for path in stages.values())]
    results = measure(names, CHOICE, ROBOTS, workers=WORKERS)
    grades = {name: grade(scenes) for name, scenes in results.items()}
    falls = {name: sum(fell for runs in scenes.values() for fell, _ in runs) for name, scenes in results.items()}
    best = min(grades, key=grades.get)
    save_plain(PPO.load(FOLDER / best, device="cpu").policy, FOLDER / final)
    (FOLDER / f"{final}.json").write_text(json.dumps(dict(curva=points, escolha=best, notas=grades, quedas=falls)))
    print("escolhida:", best)
    for name in names:
        print(f"{name:32} nota {grades[name]:6.1f} mm, {falls[name]} quedas em {ROBOTS * len(results[name])}")


if __name__ == "__main__":
    main()
