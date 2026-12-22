"""Prancha didática da etapa A. Coordenadas gráficas em milímetros."""
from xml.etree import ElementTree as ET

import matplotlib.pyplot as plt
from matplotlib.patches import Arc, Polygon
from matplotlib.transforms import Affine2D
import mujoco as mj
import numpy as np

from .model import boxes, build_xml, suspended_inertia

INK = "#173451"
TEAL = "#006e70"
RED = "#b83a1d"
BLUE = "#2857ae"


def profile(ref, cfg):
    root = ET.fromstring(build_xml(ref, cfg, cad=True))
    world = root.find("worldbody")
    world.remove(world.find("geom"))
    ET.SubElement(world, "camera", name="side", pos="0 -.5 .09",
                  xyaxes="1 0 0 0 0 1", orthographic="true", fovy=".20")
    model = mj.MjModel.from_xml_string(ET.tostring(root, encoding="unicode"))
    data = mj.MjData(model)
    mj.mj_forward(model, data)
    with mj.Renderer(model, height=540, width=540) as renderer:
        renderer.update_scene(data, camera="side")
        rgb = renderer.render()
    return np.dstack((rgb, np.where(rgb.any(axis=2), 175, 0).astype("uint8")))


def label(ax, xy, at, text, color, align="left"):
    ax.annotate(text, xy, at, ha=align, va="center", fontsize=10, color=color,
                arrowprops=dict(arrowstyle="-", color=color, lw=1.2),
                bbox=dict(fc="white", ec="none", pad=1.5), zorder=6)


def point(ax, x, z, color):
    ax.scatter(x, z, s=82, color=color, edgecolor="white", lw=1.6, zorder=7)


def box_example(ax, head):
    _, mass, pos, size = head
    for vertices, fill in [
        ([(16,111),(69,111),(69,147),(16,147)], "#cde8ef"),
        ([(16,147),(69,147),(85,161),(32,161)], "#e6f3f6"),
        ([(69,111),(85,125),(85,161),(69,147)], "#90c4d4"),
    ]:
        ax.add_patch(Polygon(vertices, fc=fill, ec=INK))
    ax.text(43, 101, "$a_i$  •  X", ha="center", color=INK)
    ax.text(77, 168, "$b_i$  •  Y", ha="center", color=INK)
    ax.text(13, 129, "$c_i$  •  Z", ha="right", color=INK)
    point(ax, 50.5, 136, BLUE)
    label(ax, (50.5,136), (24,182), "$p_i$  centro da peça", BLUE)
    ax.text(50, 86, f"Cabeça   $m_i$ = {mass*1000:.0f} g", ha="center", color=BLUE, weight="bold")
    ax.text(50, 75, " × ".join(f"{s*1000:g}" for s in size)+" mm", ha="center", color=INK)
    ax.text(50, 53, "Centro a partir do quadril", ha="center", color=INK)
    ax.text(50, 42, "$p_i$ = ("+", ".join(f"{v*1000:g}" for v in pos)+") mm",
            ha="center", color=BLUE)
    ax.set(xlim=(-5,105), ylim=(-13,199))


def explain(ref, cfg):
    parts = list(boxes(ref, cfg))
    _, center, _ = suspended_inertia(parts)
    origins = ref["neutral_origins_world_m"]
    dx = center[0]
    dz = center[2] + origins["trunk"][2] - origins["wheel_left"][2]
    theta_eq = np.arctan2(-dx, dz)
    image = profile(ref, cfg)
    R, L = ref["wheel_radius_m"]*1000, np.hypot(dx, dz)*1000
    fig, axes = plt.subplots(1, 3, figsize=(13, 5.2), gridspec_kw={"width_ratios":[1.1,1.25,1.25]})
    fig.subplots_adjust(left=.02, right=.98, wspace=.04, top=.88, bottom=.04)
    titles = ["1   Uma peça do corpo", "2   Robô na pose do CAD", "3   Pêndulo inclinado"]
    for ax, title in zip(axes, titles):
        ax.set_title(title, color=INK, fontsize=13, weight="bold", pad=10)
        ax.axis("off")
    box_example(axes[0], next(p for p in parts if p[0] == "head"))
    phi = np.radians(24)
    for ax, angle in zip(axes[1:], (0, phi+theta_eq)):
        transform = Affine2D().rotate_around(0, R, -angle) + ax.transData
        ax.imshow(image, extent=(-100,100,-10,190), transform=transform, alpha=.85 if not angle else .38)
        ax.set(xlim=(-96,106), ylim=(-13,199), aspect="equal")
        ax.plot([-85,95],[0,0],color=INK,lw=1)
        ax.plot([0,0],[R,184],ls="--",color=INK,lw=1)
        ax.text(93,-9,"+X →",ha="right",color=INK)
        ax.text(-6,184,"↑ +Z",ha="right",color=INK)
        point(ax, 0, R, TEAL)
    ax = axes[1]
    G = dx*1000, R+dz*1000
    point(ax, *G, RED)
    ax.plot([0,G[0]],[R,G[1]],color=RED,lw=2)
    label(ax, G, (46,119), "$G$  centro\nde massa", RED)
    label(ax, (0,R), (-87,42), "$E$  eixo", TEAL)
    label(ax, (-23,140), (-92,155), "$m, I$\ncorpo", INK)
    label(ax, (22,19), (42,14), "$M, J$\nrodas", TEAL)
    ax.annotate("", (0,0), (0,R), arrowprops=dict(arrowstyle="<->",color=TEAL,lw=2))
    label(ax, (0, R/2), (-85, 11), f"$r$ = {R:g} mm", TEAL)
    ax = axes[2]
    X, Z = L*np.sin(phi), R+L*np.cos(phi)
    ax.plot([0,X,X],[Z,Z,R],ls=":",color=BLUE,lw=1.5)
    ax.plot([0,X],[R,Z],color=RED,lw=2.5)
    point(ax, X, Z, RED)
    ax.add_patch(Arc((0,R),86,86,theta1=66,theta2=90,color=TEAL,lw=2))
    ax.text(8,R+47,r"$\phi$",color=TEAL,fontsize=15)
    label(ax, (X,Z), (56,123), "$G$", RED)
    label(ax, (0,R), (-81,25), "$E$  eixo", TEAL)
    label(ax, (X*.34,R+.34*(Z-R)), (49,46), r"$\ell$ = EG", RED)
    label(ax, (X/2,Z), (-85,125), "$h$  avanço", BLUE)
    label(ax, (X,(R+Z)/2), (49,84), "$z$  altura", BLUE)
    return fig
