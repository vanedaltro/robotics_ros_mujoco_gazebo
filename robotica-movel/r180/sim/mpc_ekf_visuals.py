"""Comparação de duas simulações físicas com o mesmo estimador."""

import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
import mujoco as mj
import numpy as np
from .diagram import INK, BLUE, TEAL, RED
from .model import build_xml
from .mpc import ref, cfg


def compare(runs, case):
    recovery = case == "Soltura"
    model = mj.MjModel.from_xml_string(build_xml(ref, cfg, cad=True))
    data = mj.MjData(model)
    cam = mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model, cam)
    cam.lookat[:] = [0.05, 0, 0.085]
    cam.distance, cam.azimuth, cam.elevation = 0.40, 96, -12
    fig, axes = plt.subplots(1, 2, figsize=(10, 6))
    fig.subplots_adjust(left=0.015, right=0.985, bottom=0.39, top=0.82, wspace=0.04)
    title = fig.suptitle("", weight="bold", color=INK)
    graph = fig.add_axes([0.095, 0.105, 0.87, 0.21])
    graph.set(xlabel="Tempo (s)", ylabel="Pitch (°)" if recovery else "Erro de X (mm)")
    if not recovery:
        graph.axvspan(1.5, 1.7, color=RED, alpha=0.15)
    panels = []
    for ax, name, color in zip(axes, ["Linear", "NMPC"], [BLUE, TEAL]):
        a = runs[case, name]
        t = a["t"]
        error = 1000 * (a["est"][:, 0] - a["real"][:, 0])
        curve = np.degrees(a["real"][:, 2]) if recovery else error
        ax.axis("off")
        image = ax.imshow(np.zeros((300, 500, 3), dtype=np.uint8))
        label = ax.set_title("", fontsize=11, weight="bold", color=color)
        graph.plot(t, curve, color=color, label=name, lw=1.4)
        (dot,) = graph.plot([], [], "o", color=color)
        panels.append((a, image, label, name, dot, curve))
    graph.legend(ncol=2, fontsize=8, loc="upper right")
    cursor = graph.axvline(0, color=INK, ls=":")
    with mj.Renderer(model, height=300, width=500) as renderer:

        def draw(i):
            phase = "Soltura a 18°" if recovery else "Salto no giroscópio Y"
            title.set_text(f"{phase}   •   {t[i]:.2f} s")
            cursor.set_xdata([t[i], t[i]])
            for a, image, label, name, dot, curve in panels:
                data.qpos[:] = a["poses"][i]
                mj.mj_forward(model, data)
                renderer.update_scene(data, camera=cam)
                image.set_data(renderer.render())
                dot.set_data([t[i]], [curve[i]])
                x = 1000 * a["real"][i, 0]
                est = 1000 * a["est"][i, 0]
                label.set_text(
                    f"{name}    •    real {x:+.2f} mm    |    EKF {est:+.2f} mm"
                )

        frames = (
            np.r_[0:40, 40 : len(t) : 4]
            if recovery
            else np.r_[0:140:5, 140:180, 180 : len(t) : 5]
        )
        movie = FuncAnimation(fig, draw, frames=frames, interval=50, repeat=True)
        plt.close(fig)
        return movie.to_html5_video()
