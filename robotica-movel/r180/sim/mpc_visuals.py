"""Animação sincronizada do plano calculado e da planta MuJoCo."""

import numpy as np
import mujoco as mj
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
from .diagram import INK, TEAL, RED, BLUE
from .mpc import ref, cfg, period, N
from .model import build_xml


def preview(run, name, recovery=False):
    model = mj.MjModel.from_xml_string(build_xml(ref, cfg, cad=True))
    data = mj.MjData(model)
    cam = mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model, cam)
    cam.distance, cam.azimuth, cam.elevation = 0.40, 96, -12
    cam.lookat[:] = [0.05, 0, 0.085]
    fig = plt.figure(figsize=(11, 5.4))
    view = fig.add_axes([0.01, 0.13, 0.48, 0.75])
    view.axis("off")
    image = view.imshow(np.zeros((380, 500, 3), dtype=np.uint8))
    title = fig.suptitle("", color=INK, weight="bold")
    status = view.set_title("", color=TEAL, fontsize=11)
    ax = fig.add_axes([0.57, 0.61, 0.40, 0.26])
    torque = fig.add_axes([0.57, 0.13, 0.40, 0.26])
    t = run["t"]
    j, scale, unit = (
        (2, 180 / np.pi, "Pitch (°)") if recovery else (0, 1000, "Eixo (mm)")
    )
    ax.step(t, scale * run["goal"], where="post", ls=":", color=INK, label="Alvo")
    ax.set(
        xlim=(0, t[-1] + N * period),
        ylim=(-12, 22) if recovery else (-18, 128),
        ylabel=unit,
        xlabel="Tempo (s)",
    )
    (past,) = ax.plot([], [], lw=2, color=BLUE, label="Medido")
    (future,) = ax.plot([], [], ".-", color=RED, lw=2, label="Previsto")
    ax.legend(fontsize=8, ncol=3, loc="lower right" if recovery else "upper right")
    cursor = ax.axvline(0, color=INK, ls="--", lw=1)
    bars = torque.bar(np.arange(N), np.zeros(N), color=[TEAL] + ["#9abbe2"] * (N - 1))
    for edge in (-25, 25):
        torque.axhline(edge, ls=":", color=RED)
    torque.set(
        ylim=(-28, 28),
        xlabel="Passos do plano • só o primeiro é aplicado",
        ylabel="mN·m",
    )
    torque.axhline(0, lw=0.8, color=INK)
    with mj.Renderer(model, height=380, width=500) as renderer:

        def draw(i):
            data.qpos[:] = run["poses"][i]
            mj.mj_forward(model, data)
            renderer.update_scene(data, camera=cam)
            image.set_data(renderer.render())
            title.set_text(
                f"{name}    •    {t[i]:.2f} s    |    horizonte de {1000 * N * period:.0f} ms"
            )
            status.set_text(
                f"Eixo {1000 * run['z'][i, 0]:+.1f} mm    •    pitch {np.degrees(run['z'][i, 2]):+.2f}°"
            )
            past.set_data(t[: i + 1], scale * run["z"][: i + 1, j])
            future.set_data(
                t[i] + period * np.arange(N + 1),
                scale * np.r_[run["z"][i, j], run["pred"][i, :, j]],
            )
            cursor.set_xdata([t[i], t[i]])
            for bar, value in zip(bars, run["plans"][i]):
                bar.set_height(value * 1000)

        frames = np.r_[0:40, 40 : len(t) : 4] if recovery else np.arange(0, len(t), 5)
        anim = FuncAnimation(fig, draw, frames=frames, interval=50, repeat=True)
        plt.close(fig)
        return anim.to_html5_video()
