"""Esquemas no plano XZ. As setas indicam sentidos, sem escala de intensidade."""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import Circle, FancyArrowPatch, Polygon

from .diagram import BLUE, INK, RED, TEAL, point

PURPLE = "#773aa5"
E = (0, 0)
G = (32, 74)


def panels(left, right):
    fig, axes = plt.subplots(1, 2, figsize=(11, 5), layout="constrained")
    for ax, title in zip(axes, (left, right)):
        ax.set(aspect="equal", xlim=(-72, 102), ylim=(-40, 111))
        ax.axis("off")
        ax.set_title(title, color=INK, fontsize=13, weight="bold")
    return fig, axes


def text(ax, xy, name, color=INK):
    ax.text(*xy, name, ha="center", va="center", color=color, fontsize=12, zorder=8)


def arrow(ax, start, end, color, width=2.3):
    ax.add_patch(FancyArrowPatch(start, end, arrowstyle="-|>", mutation_scale=15,
                                lw=width, color=color, shrinkA=0, shrinkB=0, zorder=5))


def turn(ax, center, radius, start, stop, color=PURPLE):
    angle = np.deg2rad(np.linspace(start, stop, 80))
    xy = np.array(center) + radius*np.column_stack((np.cos(angle), np.sin(angle)))
    ax.plot(*xy[:-4].T, color=color, lw=2.2, zorder=4)
    arrow(ax, xy[-5], xy[-1], color)


def body(ax):
    # Silhueta do corpo suspenso com a perna travada.
    tangent = np.array(G) / np.linalg.norm(G)
    normal = np.array([tangent[1], -tangent[0]])
    for w, low, high in [(5, 0, 62), (24, 61, 89), (17, 89, 108)]:
        corners = [u*normal + v*tangent for u,v in
                   [(-w,low), (w,low), (w,high), (-w,high)]]
        ax.add_patch(Polygon(corners, fc="#e0edf4", ec="#799aad", lw=1.3))
    ax.plot([0,G[0]], [0,G[1]], color=INK, lw=1, ls="--")
    point(ax, *G, INK)
    point(ax, *E, INK)


def wheel(ax, center, radius):
    ax.add_patch(Circle(center, radius, fc="#e4f3f0", ec=TEAL, lw=2))
    point(ax, *center, INK)


def free_bodies():
    fig, (a, b) = panels("Corpo suspenso  •  momentos em G", "Duas rodas  •  momentos em E")
    body(a)
    a.plot([0,0,32],[0,74,74], ":", color=INK)
    text(a, (16,81), "$h$")
    text(a, (-6,50), "$z$")
    text(a, (42,76), "$G$")
    text(a, (-7,7), "$E$")
    arrow(a, G, (32,39), RED)
    text(a, (42,45), "$mg$", RED)
    arrow(a, E, (40,0), BLUE)
    arrow(a, E, (0,33), BLUE)
    text(a, (47,0), "$H$", BLUE)
    text(a, (-7,29), "$V$", BLUE)
    turn(a, E, 18, 152, 324)
    text(a, (-1,-28), "$-U$", PURPLE)
    text(a, (-46,97), "↑ +Z   +X →")
    center, contact = (12,35), (12,-23)
    wheel(b, center, 58)
    b.plot([-63,92],[-23,-23], color=INK)
    b.plot([12,70,70],[35,35,-23], ":", color=INK)
    text(b, (77,6), "$r$")
    text(b, (20,42), "$E$")
    text(b, (12,-32), "$C_0$")
    arrow(b, center, (-29,35), BLUE)
    text(b, (-20,44), "$-H$", BLUE)
    # Peso e reação vertical são colineares. A normal termina abaixo de ambos.
    arrow(b, center, (12,1), RED)
    arrow(b, center, (12,17), BLUE)
    text(b, (24,22), "$-V$", BLUE)
    text(b, (25,6), "$Mg$", RED)
    arrow(b, contact, (12,-4), TEAL)
    arrow(b, contact, (55,-23), TEAL)
    text(b, (4,-10), "$N$", TEAL)
    text(b, (49,-15), "$F$", TEAL)
    point(b, *contact, INK)
    turn(b, center, 33, 144, 15)
    text(b, (18,77), "$+U$", PURPLE)
    return fig


def energy():
    fig, (a, b) = panels("Corpo  •  altura e velocidade de G", "Rodas  •  rotação relativa na junta")
    body(a)
    a.plot([-48,85], [0,0], ":", color=INK)
    a.plot([-38,32], [74,74], ":", color=INK)
    a.annotate("", (-30,74), (-30,0), arrowprops=dict(arrowstyle="<->", color=RED, lw=2))
    text(a, (-49,38), r"$z=\ell\cos\phi$", RED)
    text(a, (24,82), "$G$")
    text(a, (-7,-7), "$E$")
    arrow(a, E, (38,0), TEAL)
    text(a, (36,-9), r"$v=\dot x$", TEAL)
    a.plot([32,80,80],[74,74,60], ":", color=BLUE)
    arrow(a, G, (80,60), BLUE)
    text(a, (65,80), "$v_{Gx}$", BLUE)
    text(a, (91,67), "$v_{Gz}$", BLUE)
    text(a, (62,57), r"$\vec v_G$", BLUE)
    turn(a, G, 21, 176, 102)
    text(a, (1,99), r"$\omega=\dot\phi$", PURPLE)
    text(a, (12,-26), r"$P=mgz$", RED)
    center = (10,33)
    wheel(b, center, 49)
    b.plot([-61,90],[-16,-16],color=INK)
    b.plot([10,10],[-16,33],ls=":",color=TEAL)
    b.plot([10,40],[33,102],lw=6,color="#799aad")
    text(b, (0,26), "$E$")
    text(b, (18,7), "$r$", TEAL)
    turn(b, center, 41, 170, 88, TEAL)
    text(b, (-27,85), "$v/r$  roda", TEAL)
    turn(b, center, 23, 74, -18)
    text(b, (53,45), r"$\omega$  corpo", PURPLE)
    arrow(b, center, (57,33), TEAL)
    text(b, (65,33), "$v$", TEAL)
    point(b, 10,-16, INK)
    text(b, (11,-29), r"$\dot\psi=v/r-\omega$", INK)
    return fig
