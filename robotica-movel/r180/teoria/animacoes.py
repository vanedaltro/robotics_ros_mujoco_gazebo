"""Animações dos cadernos T01 a T07, T11 e T13. Recebem dados já calculados e só desenham.

Comprimentos dos desenhos em mm. Pitch positivo inclina para a frente (+X, à direita).
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import Circle, Polygon, Rectangle

from desenhos import AZUL, FPS, LARANJA, ROXO, TINTA, VERDE, VERM, cena, chao, seta, video

CORES = (AZUL, LARANJA, VERDE, ROXO)
RAIO = 30.
QUEDA = np.radians(35)      # inclinação em que o desenho considera que o robô caiu


def virgula(valor, casas=1, sinal=False):
    valor = round(valor, casas) + 0.      # evita "-0,0"
    return f"{valor:{'+' if sinal else ''}.{casas}f}".replace(".", ",")


def inclinar(pontos, phi):
    """Gira pontos (x, z) de um ângulo phi, positivo para a frente."""
    c, s = np.cos(phi), np.sin(phi)
    return np.asarray(pontos) @ np.array([[c, -s], [s, c]])


def robo(ax, cor=AZUL):
    """Desenha um robô de perfil e devolve mover(x, phi)."""
    contorno = np.array([(-22, 10), (22, 10), (22, 115), (-22, 115)])
    corpo = ax.add_patch(Polygon(contorno, fc="#e0edf4", ec=cor, lw=2, zorder=3))
    roda = ax.add_patch(Circle((0, RAIO), RAIO, fc="white", ec=TINTA, lw=2.5, zorder=4))
    raio, = ax.plot([], [], color=TINTA, lw=1.5, zorder=5)

    def mover(x, phi):
        eixo = np.array([x, RAIO])
        corpo.set_xy(eixo + inclinar(contorno, phi))
        roda.center = eixo
        ponta = eixo + inclinar([0, RAIO], x / RAIO)
        raio.set_data([x, ponta[0]], [RAIO, ponta[1]])
    return mover


def animar_robos(t, casos, titulo, largura=130, posicao=False):
    """Robôs lado a lado. casos = [(nome, x em mm, phi em rad)]. Quem passa de 35° para.

    O gráfico mostra a inclinação ou, com posicao=True, a posição do eixo.
    """
    n = len(casos)
    fig = plt.figure(figsize=(3.4 * n + 3.6, 3.7))
    grade = fig.add_gridspec(1, n + 1, width_ratios=[1] * n + [1.25], left=.01, right=.98, bottom=.15, top=.82, wspace=.1)
    fig.suptitle(titulo, color=TINTA, weight="bold")
    gr = fig.add_subplot(grade[n])
    partes = []
    for i, (nome, x, phi) in enumerate(casos):
        ax = fig.add_subplot(grade[i])
        cena(ax, (-largura, largura), (-12, 175), nome)
        chao(ax, -largura, largura)
        ax.plot([0, 0], [0, 165], ":", color=TINTA, lw=1)
        caiu = abs(phi) > QUEDA
        fim = int(caiu.argmax()) if caiu.any() else len(t)
        aviso = ax.text(0, 160, "", color=VERM, ha="center", weight="bold", fontsize=13)
        gr.plot(t[:fim], x[:fim] if posicao else np.degrees(phi[:fim]), color=CORES[i], label=nome)
        partes.append((robo(ax, CORES[i]), x, phi, fim, aviso))
    gr.axhline(0, color=TINTA, lw=.6)
    gr.set(xlabel="Tempo (s)", title="Posição do eixo (mm)" if posicao else "Inclinação (°)")
    gr.legend(fontsize=8, loc="upper left" if posicao else "upper right")
    linha = gr.axvline(t[0], color=TINTA, ls=":")

    def quadro(k):
        for mover, x, phi, fim, aviso in partes:
            i = min(k, fim - 1)
            mover(x[i], phi[i])
            aviso.set_text("caiu" if k >= fim else "")
        linha.set_xdata([t[k], t[k]])
    return video(fig, quadro, len(t))


def animar_quedas(t, pendurado, invertido):
    """T01. A mesma haste para baixo e para cima. Ângulos em graus."""
    fig, (a, b, gr) = plt.subplots(1, 3, figsize=(11, 3.9), width_ratios=[1, 1, 1.3])
    fig.subplots_adjust(left=.01, right=.98, bottom=.15, wspace=.12)
    hastes = []
    for ax, nome, sentido, cor in ((a, "pendurado: volta", -1, AZUL), (b, "invertido: foge", 1, LARANJA)):
        cena(ax, (-1.25, 1.25), (-1.25, 1.25), nome)
        ax.plot([0, 0], [0, 1.15 * sentido], ":", color=TINTA)
        fio, = ax.plot([], [], color=TINTA, lw=2)
        massa, = ax.plot([], [], "o", ms=16, color=cor, zorder=5)
        ax.plot(0, 0, "o", color=TINTA, zorder=6)
        hastes.append((fio, massa, sentido))
    pontos = []
    for y, cor, nome in ((pendurado, AZUL, "pendurado"), (invertido, LARANJA, "invertido")):
        gr.plot(t, y, color=cor, label=nome)
        pontos.append(gr.plot([], [], "o", color=cor)[0])
    gr.set(xlabel="Tempo (s)", title="Ângulo a partir do equilíbrio (°)")
    gr.legend()

    def quadro(k):
        for (fio, massa, sentido), y, ponto in zip(hastes, (pendurado, invertido), pontos):
            ang = np.radians(y[k])
            p = np.array([np.sin(ang), sentido * np.cos(ang)])
            fio.set_data([0, p[0]], [0, p[1]])
            massa.set_data([p[0]], [p[1]])
            ponto.set_data([t[k]], [y[k]])
    return video(fig, quadro, len(t))


def animar_bateria(equilibrio, curso=35, total=120):
    """T02. A bateria desliza e o corpo procura a pose com G acima do eixo."""
    fig, eixos = plt.subplots(1, 2, figsize=(9, 4.2))
    fig.subplots_adjust(left=.01, right=.99, bottom=.02, top=.84, wspace=.02)
    partes = []
    for ax, nome in zip(eixos, ("Corpo reto: G sai da vertical", "Pose de equilíbrio: G sobre o eixo")):
        cena(ax, (-110, 110), (-38, 135), nome)
        chao(ax, -105, 105, -RAIO)
        ax.plot([0, 0], [-RAIO, 130], ":", color=TINTA)
        ax.add_patch(Circle((0, 0), RAIO, fc="white", ec=TINTA, lw=2.5))
        corpo = ax.add_patch(Polygon([(0, 0)] * 4, fc="#e0edf4", ec=AZUL, lw=2, alpha=.85, zorder=3))
        bateria = ax.add_patch(Polygon([(0, 0)] * 4, fc=LARANJA, ec=TINTA, zorder=4))
        G, = ax.plot([], [], "o", ms=11, color=VERM, zorder=6)
        partes.append((corpo, bateria, G))
    texto = fig.text(.5, .93, "", ha="center", color=TINTA, fontsize=12)
    caixa = np.array([(-45, 15), (45, 15), (45, 112), (-45, 112)])
    pilha = np.array([(-12, 72), (12, 72), (12, 88), (-12, 88)])

    def quadro(k):
        x = curso * np.sin(2 * np.pi * k / total)
        centro, graus = equilibrio([100, 50], [(0, 80), (x, 80)])
        for (corpo, bateria, G), phi in zip(partes, (0, np.radians(graus))):
            corpo.set_xy(inclinar(caixa, phi))
            bateria.set_xy(inclinar(pilha + [x, 0], phi))
            G.set_data(*inclinar(centro, phi)[:, None])
        texto.set_text(f"bateria em {virgula(x, 0, True)} mm      equilíbrio em {virgula(graus, 1, True)}°")
    return video(fig, quadro, total)


def animar_recuo(t, x, phi, x_sem_zero):
    """T04. O robô recebe a ordem de avançar. Posições em mm."""
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(11, 3.9), width_ratios=[1.35, 1])
    fig.subplots_adjust(left=.01, right=.97, bottom=.14, wspace=.12)
    esquerda, direita = x.min() - 50, x.max() + 60
    cena(ax, (esquerda, direita), (-12, 175), "A ordem é avançar. O eixo recua primeiro.")
    chao(ax, esquerda, direita)
    ax.plot([0, 0], [0, 160], "--", color=VERDE)
    ax.text(0, 164, "largada", color=VERDE, ha="center")
    mover = robo(ax)
    gr.axhspan(x.min(), 0, color=VERM, alpha=.1)
    gr.axhline(0, color=TINTA, lw=.6)
    gr.plot(t, x, color=AZUL, label="R180")
    gr.plot(t, x_sem_zero, "--", color=LARANJA, label="pedido")
    ponto, = gr.plot([], [], "o", color=AZUL)
    gr.set(xlabel="Tempo (s)", title="Posição do eixo (mm)")
    gr.legend(loc="upper left")

    def quadro(k):
        mover(x[k], phi[k])
        ponto.set_data([t[k]], [x[k]])
    return video(fig, quadro, len(t))


def animar_motor(t, w, k, be, tensao):
    """T05. A roda acelera no ar e o torque disponível some."""
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(10, 3.8), width_ratios=[1, 1.4])
    fig.subplots_adjust(left=.01, right=.97, bottom=.15, wspace=.12)
    cena(ax, (-1.6, 1.6), (-1.5, 1.35), f"Roda no ar com {tensao} V")
    ax.add_patch(Circle((0, 0), 1, fc="#e4f3f0", ec=VERDE, lw=2))
    raio, = ax.plot([], [], color=TINTA, lw=2)
    texto = ax.text(0, -1.35, "", ha="center", color=TINTA, fontsize=11)
    torque = 1000 * (k * tensao - be * w)
    reta = np.linspace(0, k * tensao / be, 2)
    gr.plot(reta, 1000 * (k * tensao - be * reta), color=TINTA)
    perda, = gr.plot([], [], color=VERM, lw=3, label="perdido na força contraeletromotriz")
    sobra, = gr.plot([], [], color=VERDE, lw=3, label="torque na roda")
    ponto, = gr.plot([], [], "o", color=TINTA, ms=8)
    gr.set(xlabel="Velocidade (rad/s)", ylabel="Torque (mN·m)", ylim=(0, 1300 * k * tensao))
    gr.legend(loc="upper right", fontsize=9)
    giro = np.r_[0, np.cumsum((w[1:] + w[:-1]) / 2 * np.diff(t))]

    def quadro(i):
        raio.set_data([0, np.sin(giro[i])], [0, np.cos(giro[i])])
        perda.set_data([w[i]] * 2, [torque[i], 1000 * k * tensao])
        sobra.set_data([w[i]] * 2, [0, torque[i]])
        ponto.set_data([w[i]], [torque[i]])
        texto.set_text(f"{virgula(1000 * t[i], 0)} ms     {virgula(w[i], 0)} rad/s")
    return video(fig, quadro, len(t))


def animar_sensores(t, verdade, leituras, acelera, passo, exagero=4):
    """T07. leituras = [(nome, ângulo em rad)]. acelera marca os instantes com aceleração."""
    n = len(leituras)
    fig = plt.figure(figsize=(11, 4.8))
    grade = fig.add_gridspec(2, n, height_ratios=[1.25, 1], left=.06, right=.98, bottom=.11, top=.9, hspace=.25)
    gr = fig.add_subplot(grade[1, :])
    gr.plot(t, np.degrees(verdade), color=TINTA, lw=1.2, label="verdade")
    partes = []
    for i, (nome, y) in enumerate(leituras):
        ax = fig.add_subplot(grade[0, i])
        cena(ax, (-1.3, 1.3), (-.75, .85), nome)
        real, = ax.plot([], [], color=TINTA, lw=7, alpha=.25, solid_capstyle="round")
        lido, = ax.plot([], [], color=CORES[i], lw=3)
        partes.append((y, real, lido, ax.text(0, -.72, "", ha="center", color=CORES[i])))
        gr.plot(t, np.degrees(y), color=CORES[i], lw=.4 if i == 0 else 1.3, alpha=.8, zorder=1 + i)
    gr.fill_between(t, -12, 12, where=acelera, color=LARANJA, alpha=.12, label="acelerando")
    gr.set(ylim=(-12, 12), ylabel="Ângulo (°)", xlabel="Tempo (s)")
    gr.legend(loc="upper left", ncol=2, fontsize=8)
    linha = gr.axvline(0, color=TINTA, ls=":")

    def barra(ang):
        d = np.array([np.cos(exagero * ang), -np.sin(exagero * ang)])
        return [-d[0], d[0]], [-d[1], d[1]]

    def quadro(k):
        i = k * passo
        for y, real, lido, texto in partes:
            real.set_data(*barra(verdade[i]))
            lido.set_data(*barra(y[i]))
            texto.set_text(f"erro {virgula(np.degrees(y[i] - verdade[i]), 1, True)}°")
        linha.set_xdata([t[i], t[i]])
    return video(fig, quadro, len(t) // passo)


def animar_carrinhos(t, casos):
    """T11. casos = [(nome, posição, comando)]. Todos partem de 1 m e procuram o zero."""
    fig, eixos = plt.subplots(len(casos), 1, figsize=(9, 1.25 * len(casos) + .5))
    fig.subplots_adjust(left=.02, right=.98, bottom=.02, top=.9, hspace=.3)
    maior = max(abs(u).max() for _, _, u in casos)
    partes = []
    for ax, (nome, x, u), cor in zip(eixos, casos, CORES):
        cena(ax, (-.75, 1.3), (-.04, .22), "")
        ax.plot([-.45, 1.25], [0, 0], color=TINTA, lw=1.5)
        ax.plot([0, 0], [0, .2], "--", color=VERDE)
        ax.text(-.73, .08, nome, color=cor, fontsize=12, weight="bold")
        carro = ax.add_patch(Rectangle((0, .02), .16, .09, fc="#e0edf4", ec=cor, lw=2))
        partes.append((carro, seta(ax, (1, .16), (.1, 0), VERM), x, u))
    titulo = fig.suptitle("", color=TINTA, weight="bold")

    def quadro(k):
        for carro, forca, x, u in partes:
            carro.set_x(x[k] - .08)
            forca((x[k], .16), (.5 * u[k] / maior, 0))
        titulo.set_text(f"A seta é o comando      t = {virgula(t[k])} s")
    return video(fig, quadro, len(t))


def animar_perna(perna, D, qs, torque, total=125):
    """T13. perna(q) devolve B, C e E em mm. O servo vai e volta entre os extremos de qs."""
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(10, 4.8), width_ratios=[1, 1.15])
    fig.subplots_adjust(left=.01, right=.97, bottom=.13, wspace=.12)
    cena(ax, (-85, 65), (-122, 14), "O servo gira, o laço se fecha, a roda anda")
    caminho = np.array([perna(q)[2] for q in qs])
    ax.plot(*caminho.T, color=VERDE, lw=2, zorder=6)
    ax.plot([0, D[0]], [0, D[1]], color=TINTA, lw=9, alpha=.18, solid_capstyle="round")
    barras = {nome: ax.plot([], [], "o-", color=cor, lw=lw, ms=6, zorder=4)[0]
              for nome, cor, lw in (("coxa", AZUL, 5), ("biela", ROXO, 3), ("canela", LARANJA, 5))}
    for y, (nome, cor) in zip((4, -6, -16), (("coxa", AZUL), ("biela", ROXO), ("canela", LARANJA))):
        ax.text(25, y, nome, color=cor, fontsize=11)
    roda = ax.add_patch(Circle((0, 0), RAIO, fc="none", ec=TINTA, lw=2.5))
    graus = np.degrees(qs)
    gr.plot(graus, torque, color=TINTA)
    ponto, = gr.plot([], [], "o", ms=9, color=VERM)
    gr.set(xlabel="Servo (°)", ylabel="Torque estático (mN·m)", title="Quanto o servo segura")

    def quadro(k):
        s = (1 - np.cos(2 * np.pi * k / total)) / 2
        q = qs[0] + s * (qs[-1] - qs[0])
        B, C, E = perna(q)
        barras["coxa"].set_data([0, B[0]], [0, B[1]])
        barras["biela"].set_data([D[0], C[0]], [D[1], C[1]])
        barras["canela"].set_data([C[0], B[0], E[0]], [C[1], B[1], E[1]])
        roda.center = E
        ponto.set_data([np.degrees(q)], [np.interp(q, qs, torque)])
    return video(fig, quadro, total)


def animar_trajetos(casos, passo, largura=.121):
    """T06. Vista de cima. casos = [(nome, pontos em m, yaw em rad)]."""
    fig, eixos = plt.subplots(1, len(casos), figsize=(11, 4))
    fig.subplots_adjust(left=.02, right=.98, bottom=.02, top=.88, wspace=.05)
    partes = []
    for ax, (nome, p, psi), cor in zip(eixos, casos, CORES):
        meio = (p.max(0) + p.min(0)) / 2
        cena(ax, meio[0] + np.array([-.42, .42]), meio[1] + np.array([-.42, .42]), nome)
        rastro, = ax.plot([], [], color=cor, lw=2)
        rodas = [ax.plot([], [], color=TINTA, lw=6, solid_capstyle="butt")[0] for _ in range(2)]
        eixo, = ax.plot([], [], color=TINTA, lw=2)
        partes.append((p, psi, rastro, rodas, eixo, seta(ax, (0, 0), (.1, 0), cor)))

    def quadro(k):
        i = k * passo
        for p, psi, rastro, rodas, eixo, frente in partes:
            d = np.array([np.cos(psi[i]), np.sin(psi[i])])
            lado = np.array([-d[1], d[0]]) * largura / 2
            rastro.set_data(*p[:i + 1].T)
            for roda, s in zip(rodas, (1, -1)):
                roda.set_data(*np.array([p[i] + s * lado - .03 * d, p[i] + s * lado + .03 * d]).T)
            eixo.set_data(*np.array([p[i] - lado, p[i] + lado]).T)
            frente(p[i], .12 * d)
    return video(fig, quadro, (len(casos[0][1]) - 1) // passo + 1)


def animar_pitch_e_yaw(yaw, mundo, corpo):
    """T06. O robô mantém a inclinação e gira. Compara as duas fórmulas. Ângulos em graus."""
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(10, 4))
    fig.subplots_adjust(left=.02, right=.97, bottom=.14, wspace=.1)
    cena(ax, (-1.5, 1.7), (-1.35, 1.35), "Visto de cima, sempre inclinado 5° para a frente")
    ax.plot([-1.3, 1.4], [0, 0], ":", color=TINTA)
    ax.text(1.55, 0, "X", color=TINTA, va="center", fontsize=13)
    corpo_desenho = ax.add_patch(Polygon([(0, 0)] * 4, fc="#e0edf4", ec=AZUL, lw=2))
    inclinacao = seta(ax, (0, 0), (1, 0), AZUL)
    sombra = seta(ax, (0, 0), (1, 0), VERM)
    gr.plot(yaw, corpo, color=AZUL, label="fórmula do corpo")
    gr.plot(yaw, mundo, color=VERM, label="fórmula antiga, X do mundo")
    pontos = [gr.plot([], [], "o", color=c)[0] for c in (AZUL, VERM)]
    gr.axhline(0, color=TINTA, lw=.6)
    gr.set(xlabel="Yaw (°)", title="Pitch calculado (°)", ylim=(-6, 9), xticks=range(0, 361, 90))
    gr.legend(loc="upper center", ncol=2, fontsize=9)
    base = np.array([(-.22, -.45), (.22, -.45), (.22, .45), (-.22, .45)])

    def quadro(k):
        a = np.radians(yaw[k])
        d = np.array([np.cos(a), np.sin(a)])
        corpo_desenho.set_xy(base @ np.array([d, [-d[1], d[0]]]))
        inclinacao((0, 0), 1.1 * d)
        sombra((0, 0), (1.1 * d[0], 0))
        for ponto, y in zip(pontos, (corpo, mundo)):
            ponto.set_data([yaw[k]], [y[k]])
    return video(fig, quadro, len(yaw))
