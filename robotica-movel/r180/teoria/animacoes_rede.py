"""Animações do T14 (perna como mola), do T15 (uma rede, muitos pedidos) e do T16 (memória)."""

import matplotlib.pyplot as plt
import numpy as np
from IPython.display import HTML
from matplotlib.animation import FuncAnimation
from matplotlib.patches import Rectangle

AZUL, LARANJA, CINZA = "#1f6f8b", "#c77800", "#8a939b"


def _video(fig, desenhar, quadros, intervalo=40):
    filme = FuncAnimation(fig, desenhar, frames=quadros, interval=intervalo)
    plt.close(fig)
    return HTML(filme.to_html5_video())


def mola(x):
    """Zigue-zague entre x[0] e x[1]."""
    xs = np.linspace(x[0], x[1], 14)
    return xs, 0.12 * np.r_[0, np.tile([1, -1], 6), 0]


def animar_massas(ensaios, passo):
    """ensaios = [(nome, t, x do motor, x do corpo)]. A mola aparece muito esticada para dar para ver."""
    fig, eixos = plt.subplots(len(ensaios), 1, figsize=(8, 1.9 * len(ensaios)), layout="constrained")
    partes = []
    for ax, (nome, t, motor, corpo) in zip(np.atleast_1d(eixos), ensaios):
        ax.set(xlim=(-1.2, 2.2), ylim=(-.45, .55), yticks=[], xticks=[], title=nome)
        ax.grid(False); ax.axhline(-.3, color=CINZA, lw=1)
        a = ax.add_patch(Rectangle((0, -.3), .3, .4, color=LARANJA))
        b = ax.add_patch(Rectangle((0, -.3), .6, .6, color=AZUL))
        linha, = ax.plot([], [], color="k", lw=1)
        partes.append((a, b, linha, motor, corpo))

    def desenhar(i):
        for a, b, linha, motor, corpo in partes:
            xa, xb = np.clip(-.6 + motor[i], -1.1, .3), np.clip(.7 + corpo[i], .4, 1.6)
            a.set_x(xa); b.set_x(xb)
            xs, ys = mola((xa + .3, xb)); linha.set_data(xs, ys - .1)

    return _video(fig, desenhar, range(0, len(ensaios[0][1]), passo))


def animar_pedido(t, pedido, trajetos):
    """Um carrinho por rede e a bandeira no ponto pedido."""
    fig, eixos = plt.subplots(len(trajetos), 1, figsize=(8, 1.5 * len(trajetos)), layout="constrained")
    partes = []
    for ax, (nome, x) in zip(np.atleast_1d(eixos), trajetos.items()):
        ax.set(xlim=(-1.6, 1.6), ylim=(-.2, .7), yticks=[], title=nome); ax.grid(False)
        ax.axhline(0, color=CINZA, lw=1)
        carro = ax.add_patch(Rectangle((0, 0), .24, .2, color=AZUL))
        bandeira, = ax.plot([], [], color=LARANJA, lw=3)
        partes.append((carro, bandeira, x))

    def desenhar(i):
        for carro, bandeira, x in partes:
            carro.set_x(np.clip(x[i], -1.5, 1.5) - .12)
            bandeira.set_data([pedido[i]] * 2, [0, .6])

    return _video(fig, desenhar, range(0, len(t), 4))


def animar_pendulos(casos, limite, passo=2):
    """casos = [(nome, ângulos em rad)]. O pêndulo fica vermelho quando passa do limite."""
    fig, eixos = plt.subplots(1, len(casos), figsize=(3.6 * len(casos), 3.4), layout="constrained")
    partes = []
    for ax, (nome, angulos) in zip(np.atleast_1d(eixos), casos):
        ax.set(xlim=(-1.1, 1.1), ylim=(-.15, 1.15), xticks=[], yticks=[], title=nome, aspect="equal"); ax.grid(False)
        ax.axhline(0, color=CINZA, lw=1)
        haste, = ax.plot([], [], "o-", color=AZUL, lw=4, markersize=12, markevery=[1])
        partes.append((haste, angulos))

    def desenhar(i):
        for haste, angulos in partes:
            a = np.clip(angulos[i], -1.5, 1.5)
            haste.set_data([0, np.sin(a)], [0, np.cos(a)])
            haste.set_color("#b83a1d" if abs(a) > limite else AZUL)

    return _video(fig, desenhar, range(0, len(casos[0][1]), passo))
