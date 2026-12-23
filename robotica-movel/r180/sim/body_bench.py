"""Avaliação e vídeos dos cadernos 18 e 19."""

from concurrent.futures import ProcessPoolExecutor
from functools import partial
from multiprocessing import get_context

import matplotlib.pyplot as plt
import mujoco as mj
import numpy as np
import torch
from matplotlib.animation import FuncAnimation
from stable_baselines3 import PPO

from .arena import Cascade, LinearMPC, NonlinearMPC, ResidualPolicy
from .body_env import BodyEnv, Classic, draw_body, draw_plan
from .body_terrain import BodyTerrainEnv, Leveling, crossing, draw_terrain, surface
from .diagram import INK, RED
from .imu_env import GyroLQR, ImuEnv, ImuTerrainEnv, StudentEnv, StudentTerrainEnv
from .imu_teacher import Teacher
from .legs import LONG, SHORT, leg_xml
from .memory_env import MemoryEnv, MemoryTerrainEnv
from .rl_env import TICKS, period
from .rl_train import FOLDER
from .single_env import SingleEnv, SingleTerrainEnv, Summed, summed_lqr, summed_mpc
from .terrain_env import fill, with_terrain

KEYS = "t ahead left heading height roll pitch common turn servos opposite length x y yaw".split()


KINDS = {"clássico": Classic, "nivela": Leveling, "pid": Cascade, "mpc": LinearMPC, "nmpc": NonlinearMPC,
         "clássico+soma": summed_lqr, "mpc+soma": summed_mpc,
         "giro+soma": lambda env, *settings: Summed(GyroLQR(env, *settings)), "professor": Teacher}
IMU = "imu "  # antes do nome de um clássico: a velocidade vem das rodas e do acelerômetro


def controller(name):
    """Um nome de KINDS seguido dos ajustes, como "clássico 0.05", ou um arquivo da pasta politicas.

    Devolve uma função que recebe o ambiente e entrega o controle.
    """
    kind, *settings = name.removeprefix(IMU).split()
    if kind in KINDS:
        return lambda env: KINDS[kind](env, *map(float, settings))
    torch.set_num_threads(1)
    model = PPO.load(FOLDER / name, device="cpu")
    if name.startswith("corpo_residual"):
        return lambda env: ResidualPolicy(model, env)
    return lambda env: model


def episode(env, make, seed, **options):
    """Um ensaio com robô, pedido e ruído definidos. Erros medidos com a pose verdadeira."""
    obs, _ = env.reset(seed=seed, options=options)
    act = make(env)
    rows, poses, total, done = [], [], 0.0, False
    while not done:
        action = act if callable(act) else act.predict(obs, deterministic=True)[0]
        obs, reward, fell, late, _ = env.step(action)
        total += reward
        length = np.mean(env.legs.length(env.data))
        pose = env.true_pose()
        rows.append([env.ticks * period, *env._gap(pose), length - env.target()[5], env.truth[2], env.truth[0],
                     *env.action, length, *pose])
        poses.append(env.data.qpos.copy())
        done = fell or late
    log = dict(zip(KEYS, np.array(rows).T))
    return dict(log, poses=np.array(poses), plan=env.plan, fell=fell, reward=total)


def summary(runs):
    """Quedas contam todos. As outras medidas usam só quem terminou em pé."""
    safe = [run for run in runs if not run["fell"]]
    mean = lambda f: float(np.mean([f(run) for run in safe])) if safe else float("nan")
    return {
        "perdidos": np.array([run["fell"] for run in runs]),
        "quedas_%": 100 * float(np.mean([run["fell"] for run in runs])),
        "posição_mm": mean(lambda r: 1000 * np.mean(np.hypot(r["ahead"], r["left"]))),
        "fim_mm": mean(lambda r: 1000 * np.mean(np.hypot(r["ahead"], r["left"])[-60:])),
        "rumo_graus": mean(lambda r: np.degrees(np.mean(abs(r["heading"])))),
        "altura_mm": mean(lambda r: 1000 * np.mean(abs(r["height"]))),
        "rolagem_graus": mean(lambda r: np.degrees(np.mean(abs(r["roll"])))),
        "vibração_mNm": mean(lambda r: 25 * np.mean(abs(np.diff(r["common"])))),
    }


def world(name, terrain=False):
    """O ambiente que o controle espera. As redes dos cadernos 21 e 22 recebem uma entrada maior."""
    if name.startswith(IMU):
        return ImuTerrainEnv() if terrain else ImuEnv()
    if name.startswith("corpo_imu"):
        return StudentTerrainEnv() if terrain else StudentEnv()
    if "memoria" in name:
        return MemoryTerrainEnv() if terrain else MemoryEnv()
    if "imita" in name or "final" in name:
        return SingleTerrainEnv() if terrain else SingleEnv()
    return BodyTerrainEnv() if terrain else BodyEnv()


def evaluate(name, seeds, amount=1.0, kind=None):
    """Sem kind, os pedidos do caderno 18 no piso plano. Com kind, a travessia de um terreno."""
    make, env, runs = controller(name), world(name, bool(kind)), []
    for seed in seeds:
        rng = np.random.default_rng(seed)
        if kind:
            options = dict(scene=draw_terrain(rng, amount, kind), plan=crossing(*rng.uniform(SHORT, LONG, 2)))
        else:
            options = dict(robot=draw_body(rng, amount), plan=draw_plan(rng, env.duration))
        runs.append(episode(env, make, seed, **options))
    return runs


def measure(name, seeds, **options):
    return summary(evaluate(name, seeds, **options))


def evaluate_all(names, first_seed, count, kinds=(None,), amount=1.0, workers=8):
    """Resultado por (controle, terreno), com as mesmas cenas para todos."""
    seeds = range(first_seed, first_seed + count)
    with ProcessPoolExecutor(workers, mp_context=get_context("spawn")) as pool:
        jobs = {(name, kind): pool.submit(partial(measure, name, seeds, amount=amount, kind=kind))
                for name in names for kind in kinds}
        return {key: job.result() for key, job in jobs.items()}


def film(shots, columns=2, stride=5, scene=None, azimuth=125, distance=0.55, title=""):
    """Um painel do MuJoCo por item de shots = [(nome, ensaio, função que descreve o instante)].

    scene pode ser uma cena para todos ou uma lista, uma por painel. O ponto laranja é a posição pedida.
    """
    scenes = scene if isinstance(scene, list) else [scene] * len(shots)
    rows = -(-len(shots) // columns)
    fig, axes = plt.subplots(rows, columns, figsize=(5.4 * columns, 4 * rows), layout="constrained", squeeze=False)
    longest = max((run["t"] for _, run, _ in shots), key=len)
    panels, renderers = [], []
    for ax in axes.flat:
        ax.axis("off")
    for ax, (name, run, describe), place in zip(axes.flat, shots, scenes):
        xml = leg_xml(cad=True)
        model = mj.MjModel.from_xml_string(with_terrain(xml) if place else xml)
        if place:
            fill(model, surface(place))
        renderer, camera = mj.Renderer(model, height=340, width=480), mj.MjvCamera()
        renderers.append(renderer)
        mj.mjv_defaultFreeCamera(model, camera)
        camera.distance, camera.azimuth, camera.elevation = distance, azimuth, -16
        image = ax.imshow(np.zeros((340, 480, 3), dtype=np.uint8))
        panels.append((name, run, describe, model, mj.MjData(model), renderer, camera, image, ax, place))

    def draw(i):
        fig.suptitle(f"{title}t = {longest[i]:.1f} s", color=INK)
        for name, run, describe, model, data, renderer, camera, image, ax, place in panels:
            k = min(i, len(run["t"]) - 1)
            data.qpos[:] = run["poses"][k]
            mj.mj_forward(model, data)
            camera.lookat[:] = data.qpos[0], data.qpos[1], data.qpos[2] - 0.03
            renderer.update_scene(data, camera=camera)
            if place is None:
                mark(renderer.scene, run["plan"][k])
            image.set_data(renderer.render())
            fallen = run["fell"] and k == len(run["t"]) - 1
            ax.set_title(f"{name} • {'caiu' if fallen else describe(run, k)}", color=RED if fallen else INK, fontsize=11)

    video = FuncAnimation(fig, draw, frames=range(0, len(longest), stride), interval=1000 * TICKS * period * stride)
    plt.close(fig)
    try:
        return video.to_html5_video()
    finally:
        for renderer in renderers:
            renderer.close()


def mark(scene, row):
    """Disco no ponto pedido e um traço curto no rumo pedido."""
    x, y, yaw = row[:3]
    for shape, size, place in ((mj.mjtGeom.mjGEOM_CYLINDER, [0.012, 0.012, 0.001], [x, y, 0.001]),
                               (mj.mjtGeom.mjGEOM_BOX, [0.03, 0.003, 0.001],
                                [x + 0.04 * np.cos(yaw), y + 0.04 * np.sin(yaw), 0.001])):
        turn = np.array([[np.cos(yaw), -np.sin(yaw), 0], [np.sin(yaw), np.cos(yaw), 0], [0, 0, 1]])
        mj.mjv_initGeom(scene.geoms[scene.ngeom], shape, size, place, turn.ravel(), [1, 0.55, 0.1, 1])
        scene.ngeom += 1
