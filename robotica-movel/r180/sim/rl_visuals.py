"""Figuras e vídeo do caderno 15. Só desenham dados já calculados."""

import matplotlib.pyplot as plt
import mujoco as mj
import numpy as np
from matplotlib.animation import FuncAnimation

from .diagram import BLUE, INK, RED, TEAL
from .model import build_xml
from .rl_env import PUSH_TIME, RESIDUAL
from .sensor_bench import cfg, ref

ORANGE = "#c27800"


def variety(robots):
    """Um ponto por robô sorteado. O traço marca o robô nominal."""
    pushes = [force for robot in robots for _, force in robot.pushes]
    panels = [
        ("Massa (%)", [100 * robot.mass for robot in robots], 100),
        ("CM para a frente (mm)", [1000 * robot.com_x for robot in robots], 0),
        ("Atrito do piso", [robot.friction for robot in robots], cfg["floor_friction"][0]),
        ("Torque entregue (%)", [100 * robot.motor for robot in robots], 100),
        ("Atraso (ms)", [4 * robot.delay for robot in robots], 0),
        ("Erro fixo do pitch (°)", [np.degrees(robot.pitch_bias) for robot in robots], 0),
        ("Inclinação inicial (°)", [np.degrees(robot.tilt) for robot in robots], 0),
        ("Empurrões (N)", pushes, 0),
    ]
    fig, axes = plt.subplots(2, 4, figsize=(12, 4.6), layout="constrained")
    for ax, (title, values, nominal) in zip(axes.flat, panels):
        ax.hist(values, bins=16, color=TEAL, alpha=0.75)
        ax.axvline(nominal, color=RED, lw=2)
        ax.set(title=title, yticks=[])
    return fig


def learning(curves):
    """curves = {nome: (cor, [curva de cada semente])}."""
    fig, ax = plt.subplots(figsize=(10, 3.6), layout="constrained")
    for name, (color, runs) in curves.items():
        for i, run in enumerate(runs):
            steps, reward = np.array(run).T
            ax.plot(steps / 1e6, reward, color=color, lw=1.3, alpha=0.8, label=name if i == 0 else None)
    ax.set(xlabel="Milhões de decisões", ylabel="Retorno médio no treino (máximo 750)")
    ax.legend()
    return fig


def dots(table, columns, colors):
    """Um ponto por semente de treino. table = {controle: [resumo de cada semente]}."""
    fig, axes = plt.subplots(1, len(columns), figsize=(12, 3.2), layout="constrained", sharey=True)
    for ax, (key, title) in zip(axes, columns.items()):
        for row, (name, results) in enumerate(table.items()):
            values = [result[key] for result in results]
            ax.plot(values, [row] * len(values), "o", ms=9, alpha=0.75, color=colors[name])
        ax.set(title=title, yticks=range(len(table)), yticklabels=table)
        ax.set_xlim(left=0)
        ax.margins(y=0.2)
    axes[0].invert_yaxis()
    return fig


def duel(runs, robot, stride=5, share=RESIDUAL):
    """share é o torque que a ação 1 representa. O mesmo robô e os mesmos empurrões com controles diferentes. Quem cai fica no chão."""
    model = mj.MjModel.from_xml_string(build_xml(ref, cfg, cad=True))
    data = mj.MjData(model)
    camera = mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model, camera)
    camera.distance, camera.azimuth, camera.elevation = 0.50, 90, -8
    camera.lookat[:] = [0.10, 0, 0.08]
    fig, axes = plt.subplots(2, len(runs), figsize=(12, 6), height_ratios=[1.7, 1], layout="constrained")
    longest = max(runs.values(), key=lambda run: len(run["t"]))["t"]
    focal = 180 / np.tan(np.radians(model.vis.global_.fovy) / 2)
    target = 240 - focal * camera.lookat[0] / camera.distance  # coluna da imagem onde x = 0
    artists = []
    for (name, run), (view, bars) in zip(runs.items(), axes.T):
        view.axis("off")
        image = view.imshow(np.zeros((360, 480, 3), dtype=np.uint8))
        view.axvline(target, color="white", ls=":", lw=1.5)
        columns = bars.barh(["LQR", "correção", "motor"], [0, 0, 0], color=[BLUE, ORANGE, INK])
        for side in (-1, 1):
            bars.plot([side * 1000 * share] * 2, [0.55, 1.45], color=ORANGE, lw=2)
        bars.invert_yaxis()
        bars.set(xlim=(-27, 27), xlabel="Torque por roda (mN·m)")
        artists.append((name, run, view, image, columns))
    with mj.Renderer(model, height=360, width=480) as renderer:

        def draw(i):
            pushing = [f for start, f in robot.pushes if start <= longest[i] < start + 3 * PUSH_TIME]
            fig.suptitle(
                f"t = {longest[i]:.2f} s" + (f"    empurrão de {pushing[0]:+.1f} N" if pushing else ""),
                color=RED if pushing else INK,
            )
            for name, run, view, image, columns in artists:
                k = min(i, len(run["t"]) - 1)
                data.qpos[:] = run["poses"][k]
                mj.mj_forward(model, data)
                renderer.update_scene(data, camera=camera)
                image.set_data(renderer.render())
                fallen = run["fell"] and k == len(run["t"]) - 1
                view.set_title(
                    f"{name} • caiu" if fallen else f"{name} • eixo a {1000 * run['x'][k]:+.0f} mm",
                    color=RED if fallen else INK,
                )
                correction = 0.0 if name.startswith("LQR s") else 1000 * share * run["action"][k]
                for column, value in zip(columns, (1000 * run["base"][k], correction, 1000 * run["torque"][k])):
                    column.set_width(value)

        video = FuncAnimation(fig, draw, frames=range(0, len(longest), stride), interval=8 * stride)
        plt.close(fig)
        return video.to_html5_video()
