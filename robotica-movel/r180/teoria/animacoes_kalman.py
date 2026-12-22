"""Animações dos cadernos T08 e T09. Recebem dados já calculados e só desenham."""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import Polygon

from animacoes import virgula
from desenhos import AZUL, LARANJA, ROXO, TINTA, VERDE, VERM, cena, video


def sino(x, media, desvio):
    return np.exp(-((x - media) / desvio) ** 2 / 2) / (desvio * np.sqrt(2 * np.pi))


def elipse(media, P, escala=np.sqrt(5.991)):
    """Contorno que contém 95% de uma gaussiana de duas dimensões."""
    valores, vetores = np.linalg.eigh(P)
    a = np.linspace(0, 2 * np.pi, 80)
    circulo = np.array([np.cos(a), np.sin(a)])
    return (np.asarray(media)[:, None] + escala * vetores @ (np.sqrt(np.maximum(valores, 0))[:, None] * circulo)).T


def animar_fusao(a, sa, b, sigmas_b):
    """T08. O sensor A é fixo e a qualidade do sensor B varia."""
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(11, 3.7), width_ratios=[1.6, 1], layout="constrained")
    x = np.linspace(a - 3.2 * sa, b + 3.2 * sa, 400)
    ax.fill_between(x, sino(x, a, sa), color=AZUL, alpha=.3, label="sensor A")
    curva_b, = ax.plot([], [], color=LARANJA, lw=2, label="sensor B")
    fusao, = ax.plot([], [], color=VERDE, lw=3, label="combinação")
    centro = ax.axvline(a, color=VERDE, ls=":")
    ax.set(xlim=(x[0], x[-1]), ylim=(0, 1.1 * sino(0, 0, np.hypot(1 / sa, 1 / min(sigmas_b)) ** -1)), yticks=[],
           xlabel="Distância (cm)")
    ax.legend(loc="upper right")
    s = np.sort(sigmas_b)
    gr.plot(s, sa**2 / (sa**2 + s**2), color=TINTA)
    ponto, = gr.plot([], [], "o", ms=9, color=VERDE)
    gr.set(xlabel="Desvio do sensor B (cm)", title="Ganho K, a confiança em B", ylim=(0, 1))

    def quadro(k):
        sb = sigmas_b[k]
        K = sa**2 / (sa**2 + sb**2)
        media = a + K * (b - a)
        curva_b.set_data(x, sino(x, b, sb))
        fusao.set_data(x, sino(x, media, np.sqrt(1 - K) * sa))
        centro.set_xdata([media, media])
        ponto.set_data([sb], [K])
        ax.set_title(f"K = {virgula(K, 2)}   →   combinação em {virgula(media)} ± {virgula(np.sqrt(1 - K) * sa)} cm")
    return video(fig, quadro, len(sigmas_b))


def animar_ciclo(historia, quadros=(10, 8, 12)):
    """T08. historia = [(x, P, x_prev, P_prev, z, R, x_novo, P_novo, verdade)], tudo escalar."""
    fig, ax = plt.subplots(figsize=(10, 3.7))
    fig.subplots_adjust(left=.03, right=.97, bottom=.15, top=.9)
    maior = max(h[7] ** -.5 for h in historia) * .48
    limites = (min(h[0] for h in historia) - 2.5, max(h[6] for h in historia) + 2.5)
    s = np.linspace(*limites, 500)
    crenca, = ax.plot([], [], color=VERDE, lw=3, label="o que o filtro acredita")
    medida, = ax.plot([], [], color=LARANJA, lw=2, label="medida")
    real, = ax.plot([], [], "v", color=TINTA, ms=11, label="posição verdadeira", clip_on=False)
    ax.set(xlim=limites, ylim=(0, maior), yticks=[], xlabel="Posição no corredor (m)")
    ax.legend(loc="upper left", ncol=3, fontsize=9)
    nomes = ("prever: anda e alarga", "medir: chega uma leitura", "corrigir: aproxima e estreita")
    total = sum(quadros)

    def quadro(k):
        x, P, xp, Pp, z, R, xn, Pn, verdade = historia[k // total]
        i, fase = k % total, 0
        while i >= quadros[fase]:
            i -= quadros[fase]
            fase += 1
        u = min(1, (i + 1) / (.7 * quadros[fase]))
        media, var = [(x + u * (xp - x), P + u * (Pp - P)), (xp, Pp), (xp + u * (xn - xp), Pp + u * (Pn - Pp))][fase]
        crenca.set_data(s, sino(s, media, np.sqrt(var)))
        medida.set_data(s, sino(s, z, np.sqrt(R)) if fase else np.full_like(s, np.nan))
        real.set_data([verdade] if fase else [], [.02 * maior] if fase else [])
        ax.set_title(f"Passo {k // total + 1} · {nomes[fase]}      desvio = {virgula(np.sqrt(var), 2)} m")
    return video(fig, quadro, total * len(historia))


def animar_correlacao(historia, F_de, dt, quadros=(16, 14)):
    """T08. Plano posição e velocidade. historia = [(x, P, x_prev, P_prev, z, desvio_z, x_novo, P_novo, verdade)]."""
    fig, ax = plt.subplots(figsize=(8.5, 4.3), layout="constrained")
    crenca = ax.add_patch(Polygon(np.zeros((3, 2)), fc=VERDE, ec=VERDE, alpha=.35, lw=2, label="elipse de 95%"))
    centro, = ax.plot([], [], "o", color=VERDE)
    faixa = ax.axvspan(0, 1, color=LARANJA, alpha=.25, label="medida de posição, ±2 desvios")
    real, = ax.plot([], [], "*", color=TINTA, ms=14, label="verdade")
    todos = np.vstack([elipse(h[i], h[i + 1]) for h in historia for i in (0, 2, 6)])
    ax.set(xlim=(todos[:, 0].min() - .3, todos[:, 0].max() + .3), ylim=(todos[:, 1].min() - .3, todos[:, 1].max() + 1.3),
           xlabel="Posição (m)", ylabel="Velocidade (m/s)")
    ax.legend(loc="upper left", ncol=3, fontsize=9)
    total = sum(quadros)

    def quadro(k):
        x, P, xp, Pp, z, sz, xn, Pn, verdade = historia[k // total]
        i = k % total
        corrigindo = i >= quadros[0]
        if corrigindo:
            u = min(1, (i - quadros[0]) / (.6 * quadros[1]))
            media, cov = xp + u * (xn - xp), Pp + u * (Pn - Pp)
        else:
            u = min(1, (i + 1) / (.8 * quadros[0]))
            F = F_de(u * dt)
            media, cov = F @ x, F @ P @ F.T + u * (Pp - F_de(dt) @ P @ F_de(dt).T)
        crenca.set_xy(elipse(media, cov))
        centro.set_data([media[0]], [media[1]])
        faixa.set_x(z - 2 * sz)
        faixa.set_width(4 * sz)
        faixa.set_visible(corrigindo)
        real.set_data([verdade[0]] if corrigindo else [], [verdade[1]] if corrigindo else [])
        ax.set_title(f"Passo {k // total + 1} · " + ("corrigir: a faixa corta a elipse" if corrigindo
                                                    else "prever: a elipse se inclina"))
    return video(fig, quadro, total * len(historia))


def animar_reta_tangente(f, df, centros, sigma, xlim, amostras):
    """T09. Uma gaussiana atravessa a curva f. Compara com a passagem pela reta tangente."""
    fig, (ax, lado) = plt.subplots(1, 2, figsize=(10, 4.2), width_ratios=[1.7, 1], sharey=True, layout="constrained")
    s = np.linspace(*xlim, 400)
    ax.plot(np.degrees(s), f(s), color=TINTA, lw=2)
    reta, = ax.plot([], [], color=LARANJA, lw=2, label="reta tangente")
    nuvem, = ax.plot([], [], ".", color=AZUL, ms=3, alpha=.4, label="amostras")
    ponto, = ax.plot([], [], "o", color=VERM, ms=9, zorder=5)
    ax.set(xlabel="Ângulo (°)", ylabel="Saída", ylim=(-1.7, 1.7), xlim=np.degrees(xlim))
    ax.legend(loc="lower right")
    faixas = np.linspace(-1.7, 1.7, 69)
    meio = (faixas[1:] + faixas[:-1]) / 2
    barras = lado.barh(meio, 0 * meio, height=.05, color=AZUL, alpha=.5, label="saída real")
    aprox, = lado.plot([], [], color=LARANJA, lw=2.5, label="previsão do EKF")
    lado.set(xlim=(0, 5), xticks=[], title="Distribuição da saída")
    lado.legend(loc="lower right")
    eixo = np.linspace(-1.7, 1.7, 500)

    def quadro(k):
        c, inclinacao = centros[k], df(centros[k])
        x = c + sigma * amostras
        nuvem.set_data(np.degrees(x[:400]), f(x[:400]))
        reta.set_data(np.degrees(s), f(c) + inclinacao * (s - c))
        ponto.set_data([np.degrees(c)], [f(c)])
        for b, h in zip(barras, np.histogram(f(x), faixas, density=True)[0]):
            b.set_width(h)
        aprox.set_data(sino(eixo, f(c), max(abs(inclinacao) * sigma, 1e-3)), eixo)
        ax.set_title(f"Em {virgula(np.degrees(c), 0)}° a inclinação da reta é {virgula(inclinacao, 2, True)}")
    return video(fig, quadro, len(centros))


def animar_pendulos(t, verdade, casos):
    """T09. casos = [(nome, ângulo estimado, cor)]. O pêndulo cinza é o verdadeiro."""
    fig, eixos = plt.subplots(1, len(casos) + 1, figsize=(11, 3.7), width_ratios=[1] * len(casos) + [1.4])
    fig.subplots_adjust(left=.01, right=.98, bottom=.15, wspace=.1)
    gr = eixos[-1]
    gr.plot(t, np.degrees(verdade), color=TINTA, lw=5, alpha=.25, label="verdade")
    partes = []
    for ax, (nome, y, cor) in zip(eixos, casos):
        cena(ax, (-1.25, 1.25), (-1.25, .45), nome)
        ax.plot(0, 0, "o", color=TINTA)
        partes.append((ax.plot([], [], "o-", color=TINTA, lw=6, ms=16, alpha=.25)[0], verdade))
        partes.append((ax.plot([], [], "o-", color=cor, lw=2, ms=9)[0], y))
        gr.plot(t, np.degrees(y), color=cor, label=nome)
    gr.set(xlabel="Tempo (s)", title="Ângulo (°)")
    gr.legend(fontsize=8, loc="lower right")
    linha = gr.axvline(0, color=TINTA, ls=":")

    def quadro(k):
        for barra, y in partes:
            barra.set_data([0, np.sin(y[k])], [0, -np.cos(y[k])])
        linha.set_xdata([t[k], t[k]])
    return video(fig, quadro, len(t))


def animar_mapa(verdade, casos, marcos, alcance, visiveis, passo):
    """T09. casos = [(nome, estimativas [x, y, yaw], covariâncias)]. Vista de cima."""
    fig, eixos = plt.subplots(1, len(casos), figsize=(10, 5))
    fig.subplots_adjust(left=.01, right=.99, bottom=.02, top=.92, wspace=.02)
    partes = []
    for ax, (nome, x, P), cor in zip(eixos, casos, (LARANJA, VERDE)):
        cena(ax, (-2, 2), (-1.9, 1.9), nome)
        ax.plot(*verdade[:, :2].T, color=TINTA, lw=5, alpha=.12)
        nuvem = ax.add_patch(Polygon(np.zeros((3, 2)), fc=cor, ec=cor, alpha=.3, lw=2))
        rastro, = ax.plot([], [], color=cor, lw=1.5)
        real, = ax.plot([], [], "o", color=TINTA, ms=10, label="robô real")
        frente, = ax.plot([], [], color=TINTA, lw=2)
        estimado, = ax.plot([], [], "o", color=cor, ms=7, label="estimativa")
        ax.legend(loc="lower right", fontsize=9)
        partes.append((x, P, nuvem, rastro, real, frente, estimado))
    ax = eixos[-1]
    for m in marcos:
        ax.plot(*m, "s", color=ROXO, ms=11)
        ax.add_patch(plt.Circle(m, alcance, fc=ROXO, alpha=.07))
    ax.text(*(marcos[0] + [0, -.25]), "marco", color=ROXO, ha="center")
    raios = [ax.plot([], [], "--", color=ROXO, lw=1.5)[0] for _ in marcos]

    def quadro(k):
        i = k * passo
        p, psi = verdade[i, :2], verdade[i, 2]
        for x, P, nuvem, rastro, real, frente, estimado in partes:
            nuvem.set_xy(elipse(x[i, :2], P[i, :2, :2]))
            rastro.set_data(*x[:i + 1, :2].T)
            real.set_data([p[0]], [p[1]])
            frente.set_data([p[0], p[0] + .22 * np.cos(psi)], [p[1], p[1] + .22 * np.sin(psi)])
            estimado.set_data([x[i, 0]], [x[i, 1]])
        for raio, m, ve in zip(raios, marcos, visiveis[i]):
            raio.set_data([p[0], m[0]] if ve else [], [p[1], m[1]] if ve else [])
    return video(fig, quadro, (len(verdade) - 1) // passo + 1)
