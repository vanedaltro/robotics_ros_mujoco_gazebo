"""Animações do caderno T10. Recebem dados já calculados e só desenham."""
import matplotlib.pyplot as plt
import numpy as np
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

from animacoes import robo, virgula
from desenhos import AZUL, LARANJA, TINTA, VERDE, VERM, cena, chao, seta, video

FACES = [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)]


def animar_gravidade(rotacoes, leituras, legendas):
    """Módulo girando no espaço e o que o acelerômetro lê, em g. rotacoes levam do corpo ao mundo."""
    fig = plt.figure(figsize=(10, 4.3))
    ax = fig.add_axes([0, 0, .55, .92], projection="3d")
    gr = fig.add_axes([.62, .13, .35, .7])
    cantos = np.array([(x, y, z) for x in (-1, 1) for y in (-.7, .7) for z in (-.12, .12)])
    placa = ax.add_collection3d(Poly3DCollection(cantos[FACES], fc="#cfe3ee", ec=AZUL, lw=1.2, alpha=.8))
    eixos = [ax.plot([], [], [], color=c, lw=3)[0] for c in (VERM, VERDE, AZUL)]
    nomes = [ax.text(0, 0, 0, n, color=c, fontsize=12) for n, c in zip("XYZ", (VERM, VERDE, AZUL))]
    ax.plot([0, 0], [0, 0], [-.2, -1.5], color=TINTA, lw=2, ls="--")
    ax.text(0, 0, -1.75, "gravidade", color=TINTA, ha="center")
    ax.set(xlim=(-1.2, 1.2), ylim=(-1.2, 1.2), zlim=(-1.4, 1.2))
    ax.view_init(22, -58)
    ax.axis("off")
    barras = gr.bar(["X", "Y", "Z"], [0, 0, 0], color=[VERM, VERDE, AZUL])
    gr.set(ylim=(-1.1, 1.1), title="Leitura do acelerômetro (g)")
    gr.axhline(0, color=TINTA, lw=.8)
    titulo = fig.suptitle("", color=TINTA, weight="bold")

    def quadro(k):
        R = rotacoes[k]
        placa.set_verts((cantos @ R.T)[FACES])
        for i, (linha, nome) in enumerate(zip(eixos, nomes)):
            ponta = 1.35 * R[:, i]
            linha.set_data_3d([0, ponta[0]], [0, ponta[1]], [0, ponta[2]])
            nome.set_position_3d(1.12 * ponta)
        for b, y in zip(barras, leituras[k]):
            b.set_height(y)
        titulo.set_text(legendas[k])
    return video(fig, quadro, len(rotacoes))


def animar_braco(t, theta, aceleracao, no_eixo, no_lugar, imu):
    """O corpo balança com o eixo parado. imu = (frente, altura) em mm. Ângulos em rad."""
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(10, 4), width_ratios=[1, 1.5])
    fig.subplots_adjust(left=.01, right=.97, bottom=.14, wspace=.1)
    cena(ax, (-90, 110), (-12, 175), "Seta: aceleração da IMU")
    chao(ax, -90, 110)
    mover = robo(ax)
    ponto, = ax.plot([], [], "s", color=VERM, ms=10, zorder=8)
    forca = seta(ax, (0, 0), (1, 0), VERM)
    gr.plot(t, np.degrees(theta), color=TINTA, lw=5, alpha=.25, label="verdade")
    gr.plot(t, np.degrees(no_eixo), color=VERDE, lw=1.5, label="IMU no eixo da roda")
    gr.plot(t, np.degrees(no_lugar), color=VERM, lw=1.5, label="IMU no lugar do projeto")
    gr.set(xlabel="Tempo (s)", title="Inclinação que o acelerômetro sugere (°)", ylim=(-9, 11))
    gr.legend(fontsize=8, loc="upper right", ncol=3)
    linha = gr.axvline(0, color=TINTA, ls=":")
    maior = abs(aceleracao).max()

    def quadro(k):
        c, s = np.cos(theta[k]), np.sin(theta[k])
        p = np.array([imu[0] * c + imu[1] * s, 30 - imu[0] * s + imu[1] * c])
        mover(0, theta[k])
        ponto.set_data([p[0]], [p[1]])
        forca(p, (55 * aceleracao[k] / maior, 0))
        linha.set_xdata([t[k], t[k]])
    return video(fig, quadro, len(t))


def animar_idade(t, theta, series, passo=1):
    """O que o controlador enxerga entre uma amostra e outra. series = [(nome, valor retido, cor)]."""
    fig, ax = plt.subplots(figsize=(10, 3.6))
    fig.subplots_adjust(left=.07, right=.98, bottom=.15, top=.88)
    ax.plot(1000 * t, np.degrees(theta), color=TINTA, lw=5, alpha=.2, label="verdade")
    partes = []
    for nome, y, cor in series:
        linha, = ax.plot([], [], color=cor, lw=2, drawstyle="steps-post", label=nome)
        partes.append((linha, y))
    ponto, = ax.plot([], [], "o", color=TINTA)
    ax.set(xlabel="Tempo (ms)", ylabel="Inclinação (°)")
    ax.legend(loc="lower right", fontsize=9)

    def quadro(k):
        i = k * passo
        for linha, y in partes:
            linha.set_data(1000 * t[:i + 1], np.degrees(y[:i + 1]))
        ponto.set_data([1000 * t[i]], [np.degrees(theta[i])])
        erros = "   ".join(f"{nome}: {virgula(abs(np.degrees(y[i] - theta[i])), 2)}°" for nome, y, _ in series)
        ax.set_title("Erro só por causa da idade do dado.  " + erros, fontsize=11)
    return video(fig, quadro, len(t) // passo)
