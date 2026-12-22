"""Ilustrações e reprodução do controle longitudinal do R180."""

import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
from matplotlib.patches import Arc, Circle
import mujoco as mj
import numpy as np

from .diagram import BLUE, INK, TEAL, RED
from .model import build_xml


def states():
    fig, (ax, gain) = plt.subplots(1, 2, figsize=(11, 4.2), layout="constrained")
    for panel in (ax, gain):
        panel.axis("off")
        panel.set(xlim=(0, 10), ylim=(0, 8))
    ax.set_aspect("equal")
    ax.set_title("01    O que o robô mede", color=INK, weight="bold")
    ax.plot([0.3, 9.7], [1.3, 1.3], color=INK)
    ax.plot([1, 1], [1.3, 6.8], ls="--", color=TEAL)
    ax.text(1, 7, "Alvo", ha="center", color=TEAL)
    ax.add_patch(Circle((4, 2.3), 1, fc="#dce9f7", ec=BLUE, lw=3))
    ax.plot([4, 4], [2.3, 7.5], ":", color=INK)
    ax.plot([4, 6], [2.3, 6.5], color=BLUE, lw=9, solid_capstyle="round")
    ax.scatter([4, 6], [2.3, 6.5], s=[55, 320], color=[INK, RED], zorder=4)
    ax.text(6.55, 6.5, "Centro de massa", fontsize=9, va="center", color=RED)
    ax.add_patch(Arc((4, 2.3), 5, 5, theta1=64.5, theta2=90, color=RED, lw=2))
    ax.text(4.42, 5.1, "φ", color=RED, fontsize=15)
    ax.annotate(
        "", (8, 2.3), (5, 2.3), arrowprops=dict(arrowstyle="-|>", lw=2, color=TEAL)
    )
    ax.text(6.5, 2.6, "v", color=TEAL, fontsize=14)
    ax.annotate(
        "",
        (7.7, 4.3),
        (6, 5.5),
        arrowprops=dict(
            arrowstyle="-|>", connectionstyle="arc3,rad=-.3", lw=2, color=RED
        ),
    )
    ax.text(7.7, 5.1, "ω", color=RED, fontsize=14)
    ax.annotate("", (4, 0.7), (1, 0.7), arrowprops=dict(arrowstyle="<->", color=INK))
    ax.text(2.5, 0.1, "x − alvo", ha="center", color=INK)
    gain.set_title(
        "02    Quatro parcelas, um torque por roda", color=INK, weight="bold"
    )
    for i, (name, color) in enumerate(
        zip(
            ["Posição", "Velocidade", "Inclinação", "Taxa de pitch"],
            [INK, TEAL, RED, BLUE],
        )
    ):
        y = 6.7 - 1.75 * i
        gain.text(0.1, y, name, va="center", color=color, weight="bold")
        gain.text(
            3.8,
            y,
            f"−K{i + 1}",
            ha="center",
            va="center",
            color="white",
            bbox=dict(boxstyle="round,pad=.45", fc=color, ec="none"),
        )
        gain.annotate(
            "",
            (6.3, 4.1),
            (4.45, y),
            arrowprops=dict(arrowstyle="->", color=color, lw=1.6),
        )
    gain.text(
        6.5,
        4.1,
        "Σ",
        ha="center",
        va="center",
        fontsize=17,
        color="white",
        bbox=dict(boxstyle="circle", fc=INK),
    )
    gain.annotate("", (8.6, 4.1), (7, 4.1), arrowprops=dict(arrowstyle="->", color=INK))
    gain.text(9.2, 4.1, "τ", fontsize=20, ha="center", va="center", color=TEAL)
    gain.text(6.5, 0.35, "Aplicar o limite depois da soma", ha="center", color=INK)
    return fig


def race(ref, cfg, moves, *, event=None):
    model = mj.MjModel.from_xml_string(build_xml(ref, cfg, cad=True))
    data = mj.MjData(model)
    camera = mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model, camera)
    camera.lookat[:] = [0.05, 0, 0.085]
    camera.distance, camera.azimuth, camera.elevation = 0.39, 92, -11
    fig, axes = plt.subplots(1, 3, figsize=(12, 5.8))
    fig.subplots_adjust(left=0.01, right=0.99, top=0.81, bottom=0.39, wspace=0.04)
    title = fig.suptitle("", color=INK, weight="bold")
    graph = fig.add_axes([0.075, 0.10, 0.90, 0.21])
    base = next(iter(moves.values()))
    if event:
        graph.axvspan(*event, color=RED, alpha=0.14)
    graph.step(
        base["t"], base["goal"] * 1000, where="post", ls="--", color=INK, label="Alvo"
    )
    graph.set(xlim=(0, 6), xlabel="Tempo (s)", ylabel="Eixo (mm)")
    panels = []
    for ax, (name, a), color in zip(axes, moves.items(), [BLUE, TEAL, RED]):
        ax.axis("off")
        image = ax.imshow(np.zeros((320, 440, 3), dtype=np.uint8))
        label = ax.set_title("", color=color, weight="bold", fontsize=11)
        graph.plot(a["t"], 1000 * a["x"], color=color, lw=2, label=name)
        (dot,) = graph.plot([], [], "o", color=color)
        panels.append((image, label, name, a, dot))
    graph.legend(ncol=4, fontsize=8, loc="upper right")
    line = graph.axvline(0, color=INK, ls=":")
    with mj.Renderer(model, height=320, width=440) as renderer:

        def draw(i):
            t = base["t"][i]
            title.set_text(
                f"Mesmo alvo   •   {1000 * base['goal'][i]:.0f} mm     |     {t:.2f} s"
            )
            line.set_xdata([t, t])
            for image, label, name, a, dot in panels:
                data.qpos[:] = a["poses"][i]
                mj.mj_forward(model, data)
                renderer.update_scene(data, camera=camera)
                image.set_data(renderer.render())
                x = 1000 * a["x"][i]
                dot.set_data([t], [x])
                label.set_text(
                    f"{name}   •   {x:+.1f} mm   •   φ {np.degrees(a['phi'][i]):+.1f}°"
                )

        frames = np.searchsorted(base["t"], np.linspace(0, 6, 151))
        movie = FuncAnimation(fig, draw, frames=frames, interval=50, repeat=True)
        plt.close(fig)
        return movie.to_html5_video()
