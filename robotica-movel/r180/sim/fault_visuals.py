"""Comparação das trajetórias físicas com e sem detecção de falhas."""

import numpy as np
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
import mujoco as mj
from .diagram import INK, TEAL, RED
from .model import build_xml


def compare(
    ref,
    cfg,
    name,
    plain,
    guarded,
    *,
    fault_end=4.2,
    labels=("Sem proteção", "Com proteção"),
):
    model = mj.MjModel.from_xml_string(build_xml(ref, cfg, cad=True))
    data = mj.MjData(model)
    camera = mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model, camera)
    camera.distance, camera.azimuth, camera.elevation = 0.40, 112, -15
    fig, axes = plt.subplots(1, 2, figsize=(10, 6.4))
    fig.subplots_adjust(left=0.02, right=0.98, top=0.83, bottom=0.37, wspace=0.04)
    title = fig.suptitle("", color=INK, weight="bold")
    graph = fig.add_axes([0.10, 0.10, 0.86, 0.21])
    graph.axvspan(4, fault_end, color=RED, alpha=0.15)
    panels = []
    for ax, run, label, color in zip(axes, [plain, guarded], labels, [RED, TEAL]):
        ax.axis("off")
        image = ax.imshow(np.zeros((300, 500, 3), dtype=np.uint8))
        error = (
            np.linalg.norm(run["truth"][:, :2] - run["route"][:, 1:3], axis=1) * 1000
        )
        graph.plot(run["route"][:, 0], error, lw=2, color=color, label=label)
        panels.append(
            (image, ax.set_title("", color=color, fontsize=11), run, label, error)
        )
    graph.set(xlim=(3, 10), xlabel="Tempo simulado (s)", ylabel="Erro XY (mm)")
    graph.legend(fontsize=8)
    cursor = graph.axvline(3, color=INK, ls=":")
    with mj.Renderer(model, height=300, width=500) as renderer:

        def draw(t):
            cursor.set_xdata([t, t])
            phase = (
                "falha ativa"
                if 4 <= t < fault_end
                else ("antes da falha" if t < 4 else "após a falha")
            )
            title.set_text(f"{name}   •   {t:.2f} s   •   {phase}")
            for image, caption, run, label, error in panels:
                k = min(np.searchsorted(run["route"][:, 0], t), len(error) - 1)
                data.qpos[:] = run["poses"][k]
                mj.mj_forward(model, data)
                camera.lookat[:] = (*run["route"][k, 1:3], 0.085)
                renderer.update_scene(data, camera=camera)
                image.set_data(renderer.render())
                caption.set_text(f"{label}   •   erro {error[k]:.1f} mm")

        times = np.r_[
            np.linspace(3, 3.8, 16, endpoint=False),
            np.linspace(3.8, 4.6, 80, endpoint=False),
            np.linspace(4.6, 10, 55),
        ]
        anim = FuncAnimation(fig, draw, frames=times, interval=50, repeat=True)
        plt.close(fig)
        return anim.to_html5_video()
