"""Treina as redes dos cadernos 18 a 21: python -m sim.body_train corpo 0

O modo corpo_terreno continua a rede corpo da mesma semente, agora nos terrenos.
O segundo argumento é a semente, o terceiro o número de decisões e o quarto o de processos.
"""

import json
import sys

import torch
from stable_baselines3 import PPO
from stable_baselines3.common.monitor import Monitor
from stable_baselines3.common.vec_env import VecNormalize

from .arena import ResidualEnv
from .body_env import BodyEnv
from .body_terrain import BodyTerrainEnv
from .group_env import GroupVecEnv
from .memory_env import CurriculumEnv, MemoryCurriculumEnv, MemoryEnv
from .rl_train import FOLDER, learn, stage_file

STEPS = 3_000_000
WORKERS = 3  # com 8 robôs cada. Mudar este número muda o tamanho da coleta
GAMMA = 0.99
NOISE = (-1.0, -1.0, -1.5, -1.5)  # log do desvio inicial de exploração, um por saída
STAGES = (0, 200_000, 500_000)  # decisões em que a semente 0 é guardada para os vídeos do treino
MODES = {  # os ambientes que cada processo simula
    "corpo": [BodyEnv] * 8,
    "corpo_residual": [ResidualEnv] * 8,  # caderno 20: a rede corrige o clássico
    "corpo_memoria": [MemoryEnv] * 8,  # caderno 21
    "corpo_curriculo": [CurriculumEnv] * 8,
    "corpo_memoria_curriculo": [MemoryCurriculumEnv] * 8,
    "corpo_terreno": [BodyEnv] * 3 + [BodyTerrainEnv] * 5,
}


def monitored(make):
    return lambda: Monitor(make())


def rate(left):
    """O passo encolhe ao longo do treino."""
    return 3e-4 * max(left, 0.1)


def new_model(env, seed):
    model = PPO(
        "MlpPolicy", env, seed=seed, device="cpu", learning_rate=rate, gamma=GAMMA, gae_lambda=0.95,
        n_steps=512, batch_size=1024, n_epochs=10, target_kl=0.02,
        policy_kwargs=dict(net_arch=[128, 128], activation_fn=torch.nn.ELU),
    )
    model.policy.log_std.data[:] = torch.tensor(NOISE)
    return model


def train(mode, seed, steps, workers):
    torch.set_num_threads(1)
    env = GroupVecEnv([monitored(make) for make in MODES[mode]], workers)
    env = VecNormalize(env, norm_obs=False, norm_reward=True, gamma=GAMMA)
    model = new_model(env, seed)
    if mode == "corpo_terreno":
        model.policy.load_state_dict(PPO.load(FOLDER / f"corpo_{seed}", device="cpu").policy.state_dict())
        model.policy.log_std.data[:] = torch.tensor(NOISE)  # volta a explorar
    stages = {at: stage_file(mode, at) for at in STAGES} if (mode, seed) == ("corpo", 0) else {}
    return learn(model, env, steps, stages)


def main():
    mode, seed = sys.argv[1], int(sys.argv[2])
    steps = int(sys.argv[3]) if len(sys.argv) > 3 else STEPS
    workers = int(sys.argv[4]) if len(sys.argv) > 4 else WORKERS
    model, points = train(mode, seed, steps, workers)
    FOLDER.mkdir(exist_ok=True)
    model.save(FOLDER / f"{mode}_{seed}")
    (FOLDER / f"{mode}_{seed}.json").write_text(json.dumps(points))


if __name__ == "__main__":
    main()
