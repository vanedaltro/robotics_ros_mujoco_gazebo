"""Treina as políticas dos cadernos 15 e 16 e avalia as do 15.

Treino completo: python -m sim.rl_train residual 0
Modos: residual, puro, fixo, terreno e ajuste, que continua o residual nos terrenos. O segundo número é a semente.
"""

import json
import sys
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from multiprocessing import get_context

import numpy as np
import torch
from stable_baselines3 import PPO
from stable_baselines3.common.callbacks import BaseCallback
from stable_baselines3.common.monitor import Monitor
from stable_baselines3.common.vec_env import SubprocVecEnv, VecNormalize

from .model import ROOT
from .rl_env import RESIDUAL, TICKS, BalanceEnv, draw, lqr_gain, period
from .terrain_env import CommonOnly, TerrainEnv

FOLDER = ROOT / "politicas"
STAGES = (0, 20_000, 50_000, 150_000)  # decisões em que a semente 0 é guardada para os vídeos do treino
TUNED = "lqr 0.05 0.015"  # melhor retorno entre os LQRs nas sementes de validação
VALIDATION, TEST = 1_000_000, 2_000_000  # inícios das sementes de avaliação


def make_env(mode, amount):
    """mode="fixo" é o residual treinado sempre com o robô nominal."""
    if mode == "ajuste":
        return Monitor(CommonOnly(TerrainEnv(amount)))
    if mode == "terreno":
        return Monitor(TerrainEnv(amount))
    if mode == "fixo":
        return Monitor(BalanceEnv("residual", amount, same_robot=True))
    return Monitor(BalanceEnv(mode, amount))


def stage_file(mode, steps):
    return FOLDER / "etapas" / f"{mode}_{steps // 1000}k"


class Curve(BaseCallback):
    """Guarda o retorno médio dos episódios a cada coleta e, com stages, a política em cada etapa."""

    def __init__(self, stages=()):
        super().__init__()
        self.points, self.stages = [], dict(stages)

    def _on_step(self):
        return True

    def _on_rollout_start(self):
        for steps in [steps for steps in self.stages if self.num_timesteps >= steps]:
            self.model.save(self.stages.pop(steps))

    def _on_rollout_end(self):
        episodes = [e["r"] for e in self.model.ep_info_buffer]
        if episodes:
            self.points.append([self.num_timesteps, float(np.mean(episodes))])


def train(mode, seed=0, steps=1_000_000, amount=1.0, workers=8, stages=()):
    torch.set_num_threads(1)
    env = SubprocVecEnv([partial(make_env, mode, amount)] * workers, start_method="spawn")
    env = VecNormalize(env, norm_obs=False, norm_reward=True, gamma=0.99)
    if mode == "ajuste":  # passos menores, para não esquecer o que já sabe
        start = {"learning_rate": 1e-4, "n_steps": 4096 // workers}
        model = PPO.load(FOLDER / f"residual_{seed}", env, device="cpu", custom_objects=start, seed=seed)
        return learn(model, env, steps, stages)
    model = PPO(
        "MlpPolicy", env, seed=seed, device="cpu",
        n_steps=4096 // workers, batch_size=512, n_epochs=10,
        learning_rate=3e-4, gamma=0.99, gae_lambda=0.95, clip_range=0.2,
        policy_kwargs=dict(net_arch=[64, 64], log_std_init=-1.0),
    )
    return learn(model, env, steps, stages)


def learn(model, env, steps, stages):
    curve = Curve(stages)
    try:
        model.learn(steps, callback=curve)
    finally:
        env.close()
    return model, curve.points


def nothing(env, obs):
    return [0.0]


class Integral:
    """Soma ao LQR uma integral da posição, com o mesmo limite dado ao PPO."""

    def __init__(self, gain):
        self.gain, self.value = gain, 0.0

    def __call__(self, env, obs):
        self.value += self.gain * env.estimate[0] * TICKS * period
        self.value = float(np.clip(self.value, -RESIDUAL, RESIDUAL))
        return [self.value / RESIDUAL]


def against(env, obs):
    """Pior correção simples: sempre no sentido contrário ao LQR."""
    return [-float(np.sign(env.request))]


def policy(model):
    return lambda env, obs: model.predict(obs, deterministic=True)[0]


def controller(name):
    """Devolve o ambiente e uma fábrica de ações.

    "lqr 0.05 0.015" é o LQR com escala de posição de 5 cm e integral de 0,015 N·m/(m·s).
    "contra" sabota o LQR. Outros nomes são arquivos da pasta politicas.
    """
    if name.startswith("lqr"):
        distance, integral = (float(value) for value in name.split()[1:])
        return BalanceEnv(gain=lqr_gain(distance)), partial(Integral, integral) if integral else lambda: nothing
    if name == "contra":
        return BalanceEnv(), lambda: against
    torch.set_num_threads(1)
    act = policy(PPO.load(FOLDER / name, device="cpu"))
    return BalanceEnv("puro" if "puro" in name else "residual"), lambda: act


def episode(env, act, robot, seed):
    """Um episódio com robô e ruído definidos. Guarda uma linha por decisão."""
    obs, _ = env.reset(seed=seed, options={"robot": robot})
    rows, poses, done, total = [], [], False, 0.0
    while not done:
        action = act(env, obs)
        obs, reward, fell, late, _ = env.step(action)
        total += reward
        rows.append([env.ticks * period, *env.truth, env.base, env.action, env.applied])
        poses.append(env.data.qpos.copy())
        done = fell or late
    names = ("t", "x", "v", "lean", "rate", "base", "action", "torque")
    log = dict(zip(names, np.array(rows).T))
    return dict(log, poses=np.array(poses), fell=fell, reward=total)


def summary(runs):
    """Quedas contam todos os episódios. As outras medidas usam só os que terminaram em pé."""
    safe = [run for run in runs if not run["fell"]]
    mean = lambda f: float(np.mean([f(run) for run in safe])) if safe else float("nan")
    return {
        "quedas_%": 100 * float(np.mean([run["fell"] for run in runs])),
        "x_rms_mm": mean(lambda r: 1000 * np.sqrt(np.mean(r["x"] ** 2))),
        "x_final_mm": mean(lambda r: 1000 * np.mean(abs(r["x"][-60:]))),
        "torque_rms_mNm": mean(lambda r: 1000 * np.sqrt(np.mean(r["torque"] ** 2))),
        "vibração_mNm": mean(lambda r: 1000 * np.mean(abs(np.diff(r["torque"])))),
        "retorno": float(np.mean([run["reward"] for run in runs])),
    }


def robots(first_seed, count, amount=1.0):
    return [(draw(np.random.default_rng(first_seed + i), amount), first_seed + i) for i in range(count)]


def evaluate(name, first_seed, count, amount=1.0):
    env, act = controller(name)
    return summary([episode(env, act(), robot, seed) for robot, seed in robots(first_seed, count, amount)])


def evaluate_all(names, first_seed, count, amount=1.0, workers=8):
    """Todos enfrentam os mesmos robôs, empurrões e ruídos. Um processo por controle."""
    with ProcessPoolExecutor(workers, mp_context=get_context("spawn")) as pool:
        jobs = {name: pool.submit(evaluate, name, first_seed, count, amount) for name in names}
        return {name: job.result() for name, job in jobs.items()}


def main():
    mode, seed = sys.argv[1], int(sys.argv[2])
    steps = int(sys.argv[3]) if len(sys.argv) > 3 else 1_000_000
    workers = int(sys.argv[4]) if len(sys.argv) > 4 else 8
    stages = {steps: stage_file(mode, steps) for steps in STAGES} if seed == 0 else {}
    model, points = train(mode, seed, steps, workers=workers, stages=stages)
    FOLDER.mkdir(exist_ok=True)
    model.save(FOLDER / f"{mode}_{seed}")
    (FOLDER / f"{mode}_{seed}.json").write_text(json.dumps(points))


if __name__ == "__main__":
    main()
