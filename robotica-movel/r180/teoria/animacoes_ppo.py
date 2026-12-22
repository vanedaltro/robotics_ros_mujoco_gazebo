"""Figuras e animações do caderno T12. Recebem dados já calculados e só desenham."""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import FancyBboxPatch

from animacoes import robo, virgula
from animacoes_kalman import sino
from desenhos import AZUL, LARANJA, ROXO, TINTA, VERDE, VERM, cena, video


def caixa(ax, x, y, largura, texto, cor):
    ax.add_patch(FancyBboxPatch((x, y - .42), largura, .84, boxstyle="round,pad=.04", fc="white", ec=cor, lw=2.4))
    ax.text(x + largura / 2, y, texto, ha="center", va="center", color=cor, fontsize=11)


def ligar(ax, pontos, cor=TINTA):
    x, y = np.array(pontos, float).T
    ax.plot(x[:-1], y[:-1], color=cor, lw=1.8)
    ax.annotate("", (x[-1], y[-1]), (x[-2], y[-2]), arrowprops=dict(arrowstyle="-|>", color=cor, lw=1.8))


def desenhar_ideia():
    """O LQR por dentro e a política por fora."""
    fig, ax = plt.subplots(figsize=(11, 3.9), layout="constrained")
    cena(ax, (-.2, 12.4), (-1.1, 3.4))
    caixa(ax, 2.4, 0, 2.7, "LQR, 250 Hz\nmantém em pé", AZUL)
    caixa(ax, 2.4, 2.3, 2.7, "PPO, 125 Hz\npequena correção", LARANJA)
    caixa(ax, 5.8, 2.3, 1.3, "limite\n±40%", LARANJA)
    caixa(ax, 7.6, 0, .6, "+", TINTA)
    caixa(ax, 8.9, 0, 1.1, "limite\n±100%", TINTA)
    caixa(ax, 10.8, 0, 1.3, "robô", VERDE)
    ax.text(.55, 1.15, "estado\nestimado", ha="center", va="center", color=TINTA)
    ligar(ax, [(1.1, 1.0), (1.6, 1.0), (1.6, 0), (2.3, 0)])
    ligar(ax, [(1.1, 1.3), (1.6, 1.3), (1.6, 2.3), (2.3, 2.3)])
    ligar(ax, [(5.2, 0), (7.5, 0)], AZUL)
    ligar(ax, [(5.2, 2.3), (5.7, 2.3)], LARANJA)
    ligar(ax, [(7.2, 2.3), (7.9, 2.3), (7.9, .5)], LARANJA)
    ligar(ax, [(8.3, 0), (8.8, 0)])
    ligar(ax, [(10.1, 0), (10.7, 0)])
    ligar(ax, [(11.45, -.5), (11.45, -.95), (.55, -.95), (.55, .75)], VERDE)
    return fig


def animar_soma(t, phi, base, correcao, limite_correcao, empurrao):
    """Pêndulo com as duas parcelas do comando. empurrao = (início, fim) em s."""
    fig, (ax, barras) = plt.subplots(1, 2, figsize=(11, 4), width_ratios=[1, 1.5], layout="constrained")
    cena(ax, (-95, 95), (-8, 185))
    ax.axhline(0, color=TINTA)
    mover = robo(ax)
    aviso = ax.text(0, 172, "", ha="center", color=VERM, weight="bold")
    nomes = ["LQR", "PPO", "soma aplicada"]
    colunas = barras.barh(nomes, [0, 0, 0], color=[AZUL, LARANJA, TINTA])
    for lado in (-1, 1):
        barras.plot([lado] * 2, [-.5, 2.5], color=VERM, ls=":")
        barras.plot([lado * limite_correcao] * 2, [.55, 1.45], color=LARANJA, lw=3)
    barras.invert_yaxis()
    barras.set(xlim=(-1.15, 1.15), xlabel="Fração do torque máximo")
    barras.tick_params(axis="y", labelsize=11, length=0)

    def quadro(k):
        mover(0, phi[k])
        total = np.clip(base[k] + correcao[k], -1, 1)
        for coluna, valor in zip(colunas, (base[k], correcao[k], total)):
            coluna.set_width(valor)
        aviso.set_text("empurrão!" if empurrao[0] <= t[k] < empurrao[1] else "")
        barras.set_title(f"t = {virgula(t[k], 2)} s     inclinação {virgula(np.degrees(phi[k]), 1, True)}°")
    return video(fig, quadro, len(t))


def animar_aprendizado(t, casos, retornos):
    """casos = [(coleta, phi)]. Cada pêndulo mostra a mesma largada com a política daquela coleta."""
    fig, eixos = plt.subplots(1, len(casos) + 1, figsize=(12, 3.7), layout="constrained",
                              width_ratios=[1] * len(casos) + [1.6])
    robos = []
    for ax, (coleta, _), cor in zip(eixos, casos, (VERM, LARANJA, AZUL, VERDE)):
        cena(ax, (-70, 130), (-8, 165), f"coleta {coleta}")
        ax.axhline(0, color=TINTA)
        robos.append(robo(ax, cor))
    gr = eixos[-1]
    gr.plot(retornos, color=TINTA)
    for (coleta, _), cor in zip(casos, (VERM, LARANJA, AZUL, VERDE)):
        gr.plot(coleta, retornos[coleta], "o", ms=9, color=cor)
    gr.set(xlabel="Coleta", title="Retorno médio (máximo 100)", ylim=(-10, 105))

    def quadro(k):
        for mover, (_, phi) in zip(robos, casos):
            mover(0, phi[k])
        fig.suptitle(f"t = {virgula(t[k], 2)} s")
    return video(fig, quadro, len(t))


def animar_corte(sigma, acao, corte=.2, total=110):
    """A média da política anda em direção a uma ação boa. O objetivo do PPO para de crescer."""
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(11, 3.9), layout="constrained")
    x, medias = np.linspace(-1.6, 1.8, 300), np.linspace(0, acao, total)
    razoes = sino(acao, medias, sigma) / sino(acao, 0, sigma)
    ax.fill_between(x, sino(x, 0, sigma), color=AZUL, alpha=.25, label="política que coletou os dados")
    nova, = ax.plot([], [], color=LARANJA, lw=2.5, label="política nova")
    ax.axvline(acao, color=VERDE, ls="--", label="ação que deu certo (A = 1)")
    ax.set(ylim=(0, 1.6 * sino(0, 0, sigma)), yticks=[], xlabel="Ação")
    ax.legend(loc="upper left", fontsize=9)
    r = np.linspace(.5, razoes[-1], 200)
    gr.plot(r, r, color=TINTA, ls=":", label="sem corte")
    gr.plot(r, np.minimum(r, 1 + corte), color=ROXO, lw=2.5, label="PPO")
    gr.axvspan(1 + corte, r[-1], color=ROXO, alpha=.08)
    ponto, = gr.plot([], [], "o", ms=11, color=LARANJA)
    gr.set(xlabel="Razão ρ = nova / antiga", ylabel="Objetivo")
    gr.legend(loc="upper left")

    def quadro(k):
        nova.set_data(x, sino(x, medias[k], sigma))
        ponto.set_data([razoes[k]], [min(razoes[k], 1 + corte)])
        ax.set_title(f"ρ = {virgula(razoes[k], 2)}")
        gr.set_title("passou do limite: não há mais incentivo" if razoes[k] > 1 + corte
                     else "ainda vale a pena se aproximar", color=VERM if razoes[k] > 1 + corte else TINTA)
    return video(fig, quadro, total)
