"""Avaliação e vídeos do caderno 16."""

from concurrent.futures import ProcessPoolExecutor
from dataclasses import replace
from functools import partial
from math import cos, radians
from multiprocessing import get_context

import matplotlib.pyplot as plt
import mujoco as mj
import numpy as np
import torch
from matplotlib.animation import FuncAnimation
from stable_baselines3 import PPO

from .diagram import INK, RED
from .rl_env import PUSH_TIME, RESIDUAL, TICKS, lqr_gain, period
from .rl_train import FOLDER
from .terrain_env import HARDEST, KINDS, UNITS, TerrainEnv, draw_scene, fill, flat_view, heights, terrain_xml

def alone(env, obs):
    return [0.0, 0.0]


class Integral:
    def __init__(self, gain):
        self.gain, self.value = gain, 0.0

    def __call__(self, env, obs):
        self.value += self.gain * env.estimate[0] * TICKS * period
        self.value = float(np.clip(self.value, -RESIDUAL, RESIDUAL))
        return [self.value / RESIDUAL, 0.0]


def flat_policy(model):
    """Política com a observação do caderno 15. Ela não conhece o rumo, então só corrige o torque comum."""

    def act(env, obs):
        action = model.predict(flat_view(obs), deterministic=True)[0]
        return [float(action[0]), 0.0]

    return act


def controller(name, **options):
    """"lqr escala integral", "residual_N" do caderno 15, "ajuste_N" que o continua ou "terreno_N"."""
    if name.startswith("lqr"):
        distance, integral = (float(value) for value in name.split()[1:])
        make = partial(Integral, integral) if integral else lambda: alone
        return TerrainEnv(gain=lqr_gain(distance), **options), make
    torch.set_num_threads(1)
    model = PPO.load(FOLDER / name, device="cpu")
    if "terreno" not in name:
        return TerrainEnv(**options), lambda: flat_policy(model)
    return TerrainEnv(**options), lambda: lambda env, obs: model.predict(obs, deterministic=True)[0]


def real_error(env):
    """Distância verdadeira até o alvo, ao longo do piso médio. Não usa os encoders."""
    slope = cos(radians(env.scene.size)) if env.scene.kind == "rampa" else 1.0
    along = env.axle[0] if env.axle[0] < 0.3 else 0.3 + (env.axle[0] - 0.3) / slope
    return along - env.goal


def episode(env, act, scene, seed):
    obs, _ = env.reset(seed=seed, options={"scene": scene})
    rows, poses, done = [], [], False
    while not done:
        obs, _, fell, late, _ = env.step(act(env, obs))
        rows.append([env.ticks * period, real_error(env), env.travelled, env.lean, env.side[0], env.side[2],
                     env.axle[1], env.base, *env.action, *env.applied])
        poses.append(env.data.qpos.copy())
        done = fell or late
    names = ("t", "error", "encoder", "lean", "roll", "yaw", "y", "base", "common", "turn", "left", "right")
    return dict(zip(names, np.array(rows).T), poses=np.array(poses), fell=fell)


def summary(runs):
    safe = [run for run in runs if not run["fell"]]
    mean = lambda f: float(np.mean([f(run) for run in safe])) if safe else float("nan")
    return {
        "quedas_%": 100 * float(np.mean([run["fell"] for run in runs])),
        "fim_mm": mean(lambda r: 1000 * np.mean(abs(r["error"][-60:]))),
        "rumo_graus": mean(lambda r: np.degrees(abs(r["yaw"]).max())),
        "vibração_mNm": mean(lambda r: 1000 * np.mean(abs(np.diff(r["left"] + r["right"]))) / 2),
    }


def scenes(kind, first_seed, count, amount=1.0):
    """Robôs sorteados num terreno só, com dificuldade de 0 até o máximo de treino vezes amount."""
    result = []
    for seed in range(first_seed, first_seed + count):
        rng = np.random.default_rng(seed)
        scene = draw_scene(rng)
        sign = rng.choice((-1, 1)) if kind in ("rampa", "lateral") else 1
        result.append((replace(scene, kind=kind, size=sign * amount * HARDEST[kind] * rng.uniform()), seed))
    return result


def evaluate(name, kind, first_seed, count, amount=1.0, check_wheels=True):
    env, act = controller(name, check_wheels=check_wheels)
    return summary([episode(env, act(), scene, seed) for scene, seed in scenes(kind, first_seed, count, amount)])


def evaluate_all(names, first_seed, count, kinds=KINDS, workers=8, **options):
    """Resultado por (controle, terreno). Todos enfrentam as mesmas cenas."""
    with ProcessPoolExecutor(workers, mp_context=get_context("spawn")) as pool:
        jobs = {(name, kind): pool.submit(evaluate, name, kind, first_seed, count, **options)
                for name in names for kind in kinds}
        return {key: job.result() for key, job in jobs.items()}


def label(scene):
    if scene.kind == "plano":
        return scene.kind
    digits = 1 if scene.kind == "lateral" else 0
    return f"{scene.kind} {scene.size:+.{digits}f}{UNITS[scene.kind]}".replace(".", ",")


def film(shots, columns=2, stride=8, azimuth=60, title=""):
    """Um painel do MuJoCo por item de shots = [(nome, cena, ensaio)]. A câmera segue cada robô."""
    rows = -(-len(shots) // columns)
    fig, axes = plt.subplots(rows, columns, figsize=(5.4 * columns, 3.7 * rows), layout="constrained", squeeze=False)
    longest = max((run["t"] for _, _, run in shots), key=len)
    panels, renderers = [], []
    for ax, (name, scene, run) in zip(axes.flat, shots):
        ax.axis("off")
        model = mj.MjModel.from_xml_string(terrain_xml(cad=True))
        fill(model, heights(scene))  # antes do Renderer, que copia o relevo para a placa de vídeo
        renderer = mj.Renderer(model, height=320, width=480)
        renderers.append(renderer)
        camera = mj.MjvCamera()
        mj.mjv_defaultFreeCamera(model, camera)
        camera.distance, camera.azimuth, camera.elevation = 0.62, azimuth, -14
        image = ax.imshow(np.zeros((320, 480, 3), dtype=np.uint8))
        panels.append((name, scene, run, model, mj.MjData(model), renderer, camera, image, ax))
    for ax in axes.flat[len(shots):]:
        ax.axis("off")

    def draw(i):
        fig.suptitle(f"{title}t = {longest[i]:.2f} s", color=INK)
        for name, scene, run, model, data, renderer, camera, image, ax in panels:
            k = min(i, len(run["t"]) - 1)
            data.qpos[:] = run["poses"][k]
            mj.mj_forward(model, data)
            camera.lookat[:] = data.qpos[:3] - [0, 0, 0.03]
            renderer.update_scene(data, camera=camera)
            image.set_data(renderer.render())
            pushed = scene.kind == "lateral" and scene.push_at <= longest[i] < scene.push_at + 3 * PUSH_TIME
            fallen = run["fell"] and k == len(run["t"]) - 1
            state = "caiu" if fallen else "empurrão!" if pushed else f"alvo a {-1000 * run['error'][k]:+.0f} mm"
            ax.set_title(f"{name} • {state}", color=RED if fallen or pushed else INK, fontsize=11)

    video = FuncAnimation(fig, draw, frames=range(0, len(longest), stride), interval=8 * stride)
    plt.close(fig)
    try:
        return video.to_html5_video()
    finally:
        for renderer in renderers:
            renderer.close()
