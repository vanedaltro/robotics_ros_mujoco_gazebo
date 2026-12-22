"""Figuras de odometria e reprodução com a verdade do MuJoCo para avaliação."""

import numpy as np
import matplotlib.pyplot as plt
import mujoco as mj
from matplotlib.animation import FuncAnimation
from matplotlib.patches import Arc, Rectangle

from .diagram import INK, TEAL, BLUE, RED, profile, label, point
from .model import build_xml


def sensors(ref, cfg):
    fig, (a, b) = plt.subplots(1, 2, figsize=(11, 4.4), layout="constrained")
    a.imshow(profile(ref, cfg), extent=(-100, 100, -10, 190), alpha=0.8)
    a.set(xlim=(-110, 110), ylim=(-6, 190), aspect="equal")
    a.axis("off")
    a.set_title("Vista lateral  •  onde medimos", color=INK, weight="bold")
    origin = ref["neutral_origins_world_m"]["trunk"]
    x, _, z = 1000 * (np.array(origin) + ref["imu_body_approx_rel_trunk_m"])
    radius = ref["wheel_radius_m"] * 1000
    a.axhline(0, color=INK)
    point(a, x, z, RED)
    label(a, (x, z), (56, 136), "IMU no\ntronco", RED)
    point(a, 0, radius, TEAL)
    label(a, (0, radius), (-106, 60), "Encoder\nna junta", TEAL)
    a.annotate("", (78, 30), (35, 30), arrowprops=dict(arrowstyle="->", color=INK))
    a.text(50, 36, "+X", color=INK)
    b.set_title("Vista superior  •  curva à esquerda", color=INK, weight="bold")
    b.set(aspect="equal", xlim=(-0.65, 3.6), ylim=(-0.55, 3.35))
    b.axis("off")
    for rad, name, color in [
        (1.45, "Δs E", TEAL),
        (2.05, "Δs", INK),
        (2.65, "Δs D", BLUE),
    ]:
        b.add_patch(
            Arc((0, 2.65), 2 * rad, 2 * rad, theta1=-90, theta2=-25, color=color, lw=2)
        )
        b.text(
            rad * 0.65,
            2.65 - rad * 0.78 - 0.13,
            name,
            color=color,
            ha="center",
            rotation=39,
            bbox=dict(fc="white", ec="none", pad=1),
        )
    b.plot(
        [0, 0, 2.65 * np.cos(np.radians(25))],
        [0, 2.65, 2.65 - 2.65 * np.sin(np.radians(25))],
        ":",
        color=INK,
    )
    b.add_patch(Arc((0, 2.65), 1.2, 1.2, theta1=-90, theta2=-25, color=RED, lw=2))
    b.text(0.39, 1.98, "Δψ", color=RED)
    b.text(-0.2, 2.87, "Centro da curva", color=INK)
    for y, color in [(1.2, TEAL), (0, BLUE)]:
        b.add_patch(Rectangle((-0.21, y - 0.05), 0.42, 0.1, fc=color))
    b.annotate(
        "", (-0.35, 0), (-0.35, 1.2), arrowprops=dict(arrowstyle="<->", color=INK)
    )
    b.text(-0.56, 0.55, "L", color=INK)
    b.annotate(
        "", (0.62, 0.60), (0, 0.60), arrowprops=dict(arrowstyle="-|>", color=INK, lw=2)
    )
    b.text(0, -0.33, "Início", ha="center", color=INK)
    return fig


def movie(ref, cfg, truth, result):
    model = mj.MjModel.from_xml_string(build_xml(ref, cfg, cad=True))
    data = mj.MjData(model)
    camera = mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model, camera)
    camera.distance, camera.azimuth, camera.elevation = 0.4, 110, -22
    fig = plt.figure(figsize=(11, 6.6))
    view = fig.add_axes([0.015, 0.33, 0.54, 0.55])
    view.axis("off")
    image = view.imshow(np.zeros((360, 610, 3), dtype=np.uint8))
    title = fig.suptitle("", color=INK, weight="bold")
    ax = fig.add_axes([0.63, 0.40, 0.33, 0.43])
    idx = result["index"]
    times = truth["t"][idx]
    xy = truth["x"][idx] + 1j * truth["y"][idx]
    ax.plot(xy.real, xy.imag, "--", color=INK, lw=2, label="MuJoCo")
    ax.set(xlabel="X (m)", ylabel="Y (m)", aspect="equal")
    ax.margins(0.18)
    graph = fig.add_axes([0.09, 0.10, 0.85, 0.17])
    graph.set(xlim=(0, times[-1]), xlabel="Tempo simulado (s)", ylabel="Erro XY (mm)")
    cursor = graph.axvline(0, color=INK, ls=":")
    artists = []
    for key, color in [("Encoders", RED), ("Fusão", TEAL)]:
        pos, yaw = result[key]
        graph.plot(times, 1000 * abs(pos - xy), color=color, lw=2)
        (line,) = ax.plot([], [], color=color, lw=2, label=key)
        ax.update_datalim(np.column_stack((pos.real, pos.imag)))
        arrow = ax.quiver(
            [0], [0], [1], [0], color=color, angles="xy", scale=8, width=0.012, zorder=5
        )
        artists.append((pos, yaw, line, arrow))
    ax.autoscale_view()
    ax.legend(ncol=3, loc="lower center", bbox_to_anchor=(0.5, 1.02), fontsize=8)
    if result["rejected"].any():
        graph.fill_between(
            times,
            0,
            1,
            where=result["rejected"],
            transform=graph.get_xaxis_transform(),
            color=RED,
            alpha=0.12,
            step="pre",
        )
    with mj.Renderer(model, height=360, width=610) as renderer:

        def draw(k):
            data.qpos[:] = truth["poses"][idx[k]]
            mj.mj_forward(model, data)
            camera.lookat[:] = (xy[k].real, xy[k].imag, 0.086)
            renderer.update_scene(data, camera=camera)
            image.set_data(renderer.render())
            for pos, yaw, line, arrow in artists:
                line.set_data(pos.real[: k + 1], pos.imag[: k + 1])
                arrow.set_offsets([[pos.real[k], pos.imag[k]]])
                arrow.set_UVC([np.cos(yaw[k])], [np.sin(yaw[k])])
            cursor.set_xdata([times[k]] * 2)
            error = 1000 * abs(result["Fusão"][0][k] - xy[k])
            status = "Yaw só pelo gyro" if result["rejected"][k] else "Fusão ativa"
            title.set_text(
                f"{times[k]:.1f} s   •   {status}   •   erro XY da fusão {error:.1f} mm   •   2×"
            )

        anim = FuncAnimation(fig, draw, frames=len(idx), interval=50, repeat=True)
        plt.close(fig)
        return anim.to_html5_video()
