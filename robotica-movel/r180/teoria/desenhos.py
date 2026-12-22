"""Figuras e animações do tutorial de Newton e Lagrange."""
import matplotlib.pyplot as plt
import numpy as np
from IPython.display import HTML
from matplotlib.animation import FuncAnimation
from matplotlib.patches import Arc, Circle, FancyArrowPatch, Polygon, Rectangle

TINTA, AZUL, VERM, VERDE, ROXO, LARANJA = "#173451", "#2857ae", "#b83a1d", "#00796b", "#773aa5", "#c77800"
FPS = 25


def video(fig, quadro, total):
    """Transforma a função quadro(k) em um vídeo embutido no caderno."""
    filme = FuncAnimation(fig, quadro, frames=total, interval=1000 / FPS)
    plt.close(fig)
    return HTML(filme.to_html5_video())


def cena(ax, xlim, ylim, titulo=""):
    ax.set(xlim=xlim, ylim=ylim, aspect="equal")
    ax.set_title(titulo, color=TINTA, weight="bold", fontsize=12)
    ax.axis("off")


def seta(ax, inicio, vetor, cor, nome="", lado=(0, 0)):
    fim = np.add(inicio, vetor)
    flecha = ax.add_patch(FancyArrowPatch(inicio, fim, arrowstyle="-|>", mutation_scale=16, lw=2.4,
                                          color=cor, shrinkA=0, shrinkB=0, zorder=6))
    texto = ax.text(*np.add(fim, lado), nome, color=cor, ha="center", va="center", fontsize=13, zorder=7)

    def mover(inicio, vetor):
        fim = np.add(inicio, vetor)
        flecha.set_positions(inicio, fim)
        flecha.set_visible(np.hypot(*vetor) > 1e-3)
        texto.set_position(np.add(fim, lado))
    return mover


def mola(x0, x1, z, voltas=9, altura=.13):
    s = np.linspace(0, 1, 2 * voltas + 2)
    zig = altura * np.array([0, 0] + [1, -1] * (voltas - 1) + [0, 0])
    return x0 + s * (x1 - x0), z + zig


def chao(ax, x0, x1, z=0):
    ax.plot([x0, x1], [z, z], color=TINTA, lw=1.5)
    for x in np.linspace(x0, x1, 26)[:-1]:
        ax.plot([x, x - .03 * (x1 - x0)], [z, z - .03 * (x1 - x0)], color=TINTA, lw=.6)


# ---------- figuras paradas

def receita_newton():
    fig, eixos = plt.subplots(1, 3, figsize=(12, 3.3), layout="constrained")
    for ax, titulo in zip(eixos, ["1  Observe o sistema", "2  Isole o corpo", "3  Troque o resto por forças"]):
        cena(ax, (-1.5, 1.9), (-.8, 1.5), titulo)
    for ax in eixos[:2]:
        ax.add_patch(Rectangle((-.35, 0), .9, .7, fc="#e0edf4", ec=AZUL, lw=2))
        ax.text(.1, .35, "$m$", ha="center", va="center", fontsize=14)
    ax = eixos[0]
    chao(ax, -1.4, 1.7)
    ax.plot([-1.4, -1.4], [0, 1.1], color=TINTA, lw=3)
    ax.plot(*mola(-1.4, -.35, .35), color=LARANJA, lw=2)
    eixos[1].add_patch(Rectangle((-.6, -.25), 1.4, 1.2, fc="none", ec=ROXO, lw=1.6, ls="--"))
    eixos[1].text(.1, 1.12, "fronteira", color=ROXO, ha="center")
    ax = eixos[2]
    ax.plot(.1, .35, "o", color=AZUL, ms=13)
    seta(ax, (.1, .35), (0, -.8), VERM, "$mg$", (.28, .05))
    seta(ax, (.1, .35), (0, .8), VERDE, "$N$", (.22, 0))
    seta(ax, (.1, .35), (-.95, 0), LARANJA, "$-kx$", (0, .2))
    return fig


def forcas_pendulo():
    fig, eixos = plt.subplots(1, 2, figsize=(11, 4.2), layout="constrained")
    ang = np.radians(35)
    G = np.array([np.sin(ang), -np.cos(ang)])
    for ax, titulo in zip(eixos, ["Forças sobre a massa", "O peso visto pelo fio"]):
        cena(ax, (-.7, 1.5), (-1.65, .2), titulo)
        ax.plot([-.35, .35], [0, 0], color=TINTA, lw=3)
        ax.plot([0, 0], [0, -1.25], ":", color=TINTA)
        ax.plot([0, G[0]], [0, G[1]], color=TINTA, lw=1.8)
        ax.add_patch(Arc((0, 0), .7, .7, theta1=270, theta2=270 + 35, color=TINTA))
        ax.text(.14, -.45, r"$\theta$", fontsize=13)
        ax.plot(*G, "o", ms=16, color=AZUL, zorder=5)
    a, b = eixos
    a.text(.12, -.27 + .1, r"$\ell$", fontsize=13)
    seta(a, G, -.55 * G, LARANJA, "$S$", (.13, .02))
    seta(a, G, (0, -.6), VERM, "$mg$", (.17, 0))
    tang = -np.array([np.cos(ang), np.sin(ang)])
    seta(b, G, (0, -.6), "#d9a79b", "$mg$", (.17, 0))
    seta(b, G, .6 * np.sin(ang) * tang, VERM, r"$mg\,\sin\theta$", (.02, -.13))
    seta(b, G, .6 * np.cos(ang) * G, ROXO, r"$mg\,\cos\theta$", (.32, 0))
    return fig


def deslocamento_virtual():
    fig, ax = plt.subplots(figsize=(6.2, 4.2), layout="constrained")
    cena(ax, (-.8, 1.7), (-1.55, .25), "O movimento permitido e a força de vínculo")
    ang = np.radians(35)
    G = np.array([np.sin(ang), -np.cos(ang)])
    t = np.radians(np.linspace(-120, -20, 80))
    ax.plot(np.cos(t), np.sin(t), "--", color=VERDE, lw=1.4)
    ax.text(-.55, -1.1, "caminho\npermitido", color=VERDE, ha="center")
    ax.plot([0, G[0]], [0, G[1]], color=TINTA, lw=1.8)
    ax.plot(0, 0, "o", color=TINTA)
    ax.plot(*G, "o", ms=15, color=AZUL, zorder=5)
    direcao = np.array([np.cos(ang), np.sin(ang)])
    seta(ax, G, .6 * direcao, VERDE, r"$\partial\mathbf{r}/\partial\theta$", (.27, .03))
    seta(ax, G, -.5 * G, LARANJA, "$\\mathbf{S}$", (-.12, -.02))
    canto = np.array([G - .1 * G, G - .1 * G + .1 * direcao, G + .1 * direcao])
    ax.plot(*canto.T, color=TINTA, lw=1)
    ax.text(.75, -1.35, r"$\mathbf{S}\cdot\partial\mathbf{r}/\partial\theta=0$", fontsize=14, color=TINTA)
    return fig


def roda_e_carrinho():
    fig, (a, b) = plt.subplots(1, 2, figsize=(11, 3.9), layout="constrained")
    cena(a, (-1.8, 2.1), (-.4, 2.3), "Roda com motor")
    chao(a, -1.7, 2)
    a.add_patch(Circle((0, 1), 1, fc="#e4f3f0", ec=VERDE, lw=2))
    a.plot(0, 1, "o", color=TINTA)
    seta(a, (0, 1), (0, -.42), VERM, "$Mg$", (.27, .02))
    seta(a, (0, 0), (0, .42), VERDE, "$N$", (-.18, 0))
    seta(a, (0, 0), (1.05, 0), LARANJA, "$f$", (.15, .12))
    t = np.radians(np.linspace(150, 40, 60))
    a.plot(.62 * np.cos(t), 1 + .62 * np.sin(t), color=ROXO, lw=2.4)
    seta(a, (.62 * np.cos(t[-6]), 1 + .62 * np.sin(t[-6])), (.13, -.12), ROXO)
    a.text(0, 1.74, "$U$", color=ROXO, ha="center", fontsize=13)
    cena(b, (-1.9, 1.7), (-.3, 2.1), "Carrinho com haste")
    chao(b, -1.8, 1.6)
    ang = np.radians(24)
    E, G = np.array([0, .4]), np.array([0, .4]) + .72 * np.array([np.sin(ang), np.cos(ang)])
    ponta = 2 * G - E
    b.add_patch(Rectangle((-.5, .12), 1, .5, fc="#e0edf4", ec=AZUL, lw=2))
    for x in (-.3, .3):
        b.add_patch(Circle((x, .1), .1, fc="white", ec=TINTA, lw=1.5))
    b.plot([E[0], ponta[0]], [E[1], ponta[1]], color=TINTA, lw=5, solid_capstyle="round")
    b.plot([0, 0], [.4, 1.9], ":", color=TINTA)
    b.plot(*G, "o", color=VERM, ms=9, zorder=5)
    b.text(G[0] + .16, G[1] + .02, "$G$", color=VERM, fontsize=13)
    b.text(.13, 1.5, r"$\phi$", fontsize=13)
    seta(b, (-1.35, .37), (.78, 0), LARANJA, "$F$", (-.45, .2))
    seta(b, G, (0, -.5), VERM, "$mg$", (.38, .1))
    return fig


# ---------- animações

def animar_bola(g=9.81):
    v0, total = np.array([2.2, 6.]), 2 * 6. / g
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(10, 4), width_ratios=[1.25, 1])
    fig.subplots_adjust(left=.03, right=.97, bottom=.15, wspace=.18)
    cena(ax, (-.4, 3.6), (-.75, 2.5), "O peso não muda. A velocidade muda.")
    chao(ax, -.3, 3.4)
    rastro, = ax.plot([], [], ":", color=TINTA)
    bola, = ax.plot([], [], "o", ms=15, color=AZUL, zorder=5)
    vel = seta(ax, (0, 0), (1, 1), VERDE, "$\\mathbf{v}$", (.13, .08))
    peso = seta(ax, (0, 0), (0, -1), VERM, "$m\\mathbf{g}$", (.22, .05))
    t = np.linspace(0, total, 200)
    gr.plot(t, 0 * t + v0[0], color=LARANJA, label="$v_x$, sem força")
    gr.plot(t, v0[1] - g * t, color=VERM, label="$v_z$, com o peso")
    linha = gr.axvline(0, color=TINTA, ls=":")
    gr.axhline(0, color=TINTA, lw=.6)
    gr.set(xlabel="Tempo (s)", ylabel="Velocidade (m/s)")
    gr.legend(fontsize=9, loc="upper right")

    def quadro(k):
        s = min(k / 75, 1) * total
        q = np.linspace(0, s, 60)
        rastro.set_data(v0[0] * q, v0[1] * q - g * q**2 / 2)
        p = np.array([v0[0] * s, v0[1] * s - g * s**2 / 2])
        bola.set_data([p[0]], [p[1]])
        vel(p, .17 * np.array([v0[0], v0[1] - g * s]))
        peso(p, (0, -.55))
        linha.set_xdata([s, s])
    return video(fig, quadro, 90)


def animar_mola(t, x, v, m, k):
    fig, (ax, barras, gr) = plt.subplots(1, 3, figsize=(11, 3.6), width_ratios=[1.5, .7, 1.2])
    fig.subplots_adjust(left=.02, right=.98, bottom=.17, wspace=.25)
    cena(ax, (-1.7, 1.3), (-.45, 1.25), "A força aponta para o equilíbrio")
    chao(ax, -1.6, 1.2)
    ax.plot([-1.6, -1.6], [0, 1], color=TINTA, lw=3)
    ax.plot([0, 0], [0, 1.1], ":", color=TINTA)
    linha, = ax.plot([], [], color=LARANJA, lw=2)
    bloco = ax.add_patch(Rectangle((0, 0), .5, .5, fc="#e0edf4", ec=AZUL, lw=2))
    forca = seta(ax, (0, .7), (1, 0), VERM, "$-kx$", (0, .16))
    T, U = m * v**2 / 2, k * x**2 / 2
    colunas = barras.bar(["$T$", "$P$", "soma"], [0, 0, 0], color=[VERDE, LARANJA, TINTA])
    barras.set(ylim=(0, 1.15 * (T + U).max()), title="Energia (J)")
    gr.plot(t, x, color=AZUL)
    ponto, = gr.plot([], [], "o", color=AZUL)
    gr.axhline(0, color=TINTA, lw=.6)
    gr.set(xlabel="Tempo (s)", title="Posição (m)")

    def quadro(i):
        linha.set_data(*mola(-1.6, x[i] - .25, .25))
        bloco.set_x(x[i] - .25)
        forca((x[i], .7), (-.9 * x[i], 0))
        for c, h in zip(colunas, (T[i], U[i], T[i] + U[i])):
            c.set_height(h)
        ponto.set_data([t[i]], [x[i]])
    return video(fig, quadro, len(t))


def animar_pendulo(t, th, tracao, peso):
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(10, 4.2))
    fig.subplots_adjust(left=.02, right=.97, bottom=.14, wspace=.12)
    cena(ax, (-1.4, 1.4), (-1.85, .25), "A tração muda para manter o fio esticado")
    ax.plot([-.35, .35], [0, 0], color=TINTA, lw=3)
    arco = np.linspace(-abs(th).max(), abs(th).max(), 80)
    ax.plot(np.sin(arco), -np.cos(arco), "--", color=VERDE, lw=1)
    fio, = ax.plot([], [], color=TINTA, lw=1.8)
    massa, = ax.plot([], [], "o", ms=17, color=AZUL, zorder=5)
    fs = seta(ax, (0, 0), (0, 1), LARANJA, "$S$", (.12, .03))
    fp = seta(ax, (0, 0), (0, -1), VERM, "$mg$", (.17, 0))
    gr.plot(t, tracao / peso, color=LARANJA)
    gr.axhline(1, color=VERM, ls="--", lw=1.2, label="peso")
    ponto, = gr.plot([], [], "o", color=LARANJA)
    gr.set(xlabel="Tempo (s)", title="Tração / peso", ylim=(0, 2.5))
    gr.legend(loc="upper right")

    def quadro(i):
        G = np.array([np.sin(th[i]), -np.cos(th[i])])
        fio.set_data([0, G[0]], [0, G[1]])
        massa.set_data([G[0]], [G[1]])
        fs(G, -.36 * tracao[i] / peso * G)
        fp(G, (0, -.36))
        ponto.set_data([t[i]], [tracao[i] / peso])
    return video(fig, quadro, len(t))


def animar_acao(t, verdadeiro, desvio, eps, acao):
    """eps e acao são as curvas já calculadas. O ponto percorre a curva."""
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(10, 3.8), layout="constrained")
    ax.plot(t, verdadeiro, "--", color=VERDE, lw=2, label="caminho real")
    tentativa, = ax.plot([], [], color=VERM, lw=2.2, label="tentativa")
    ax.plot([t[0], t[-1]], [verdadeiro[0], verdadeiro[-1]], "o", color=TINTA, zorder=5)
    ax.set(ylim=(-.8, 2.2), xlabel="Tempo (s)", ylabel="Altura (m)", title="Mesmo começo, mesmo fim")
    ax.legend(loc="lower center", ncol=2, fontsize=9)
    gr.plot(eps, acao, color=TINTA)
    gr.axhline(acao.min(), color=VERDE, ls="--", lw=1)
    ponto, = gr.plot([], [], "o", ms=10, color=VERM)
    gr.set(xlabel="Tamanho do desvio ε (m)", ylabel="Ação (J·s)", title="No caminho real a curva fica plana")
    total = 100

    def quadro(k):
        e = eps[-1] * np.cos(2 * np.pi * k / total)
        tentativa.set_data(t, verdadeiro + e * desvio)
        ponto.set_data([e], [np.interp(e, eps, acao)])
    return video(fig, quadro, total)


def animar_roda():
    fig, ax = plt.subplots(figsize=(10, 3.2))
    fig.subplots_adjust(left=.01, right=.99, bottom=.02, top=.88)
    cena(ax, (-1.4, 14), (-.5, 2.9), "Quando o ponto marcado toca o chão, sua velocidade é zero")
    chao(ax, -1.3, 13.9)
    roda = ax.add_patch(Circle((0, 1), 1, fc="#e4f3f0", ec=VERDE, lw=2))
    raio, = ax.plot([], [], color=TINTA, lw=1.5)
    rastro, = ax.plot([], [], ":", color=VERM, lw=1.8)
    ponto, = ax.plot([], [], "o", color=VERM, ms=9, zorder=7)
    centro = seta(ax, (0, 1), (1, 0), VERDE)
    borda = seta(ax, (0, 0), (1, 0), VERM)
    aviso = ax.text(6.3, 2.62, "", ha="center", color=VERM, fontsize=12)

    def quadro(k):
        a = 4 * np.pi * k / 124
        q = np.linspace(0, a, 200)
        rastro.set_data(q - np.sin(q), 1 - np.cos(q))
        p = np.array([a - np.sin(a), 1 - np.cos(a)])
        roda.center = (a, 1)
        raio.set_data([a, p[0]], [1, p[1]])
        ponto.set_data([p[0]], [p[1]])
        centro((a, 1), (.8, 0))
        v = np.array([1 - np.cos(a), np.sin(a)])
        borda(p, .8 * v)
        valor = f"{np.hypot(*v):.2f}".replace(".", ",")
        aviso.set_text(f"velocidade do ponto = {valor} × velocidade do eixo")
    return video(fig, quadro, 125)


def animar_carrinho(t, x, phi, l, m, M, lento):
    cm = (M * x + m * (x + l * np.sin(phi))) / (m + M)
    escala = .5 / l                      # o desenho tem sempre o mesmo tamanho
    xd, cmd, ld = x * escala, cm * escala, .5
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(11, 4.1), width_ratios=[1.3, 1])
    fig.subplots_adjust(left=.01, right=.97, bottom=.14, wspace=.14)
    cena(ax, (-1.1, 1.25), (-.12, 1.35), f"A haste cai e o carrinho recua  ({lento}× mais lento)")
    chao(ax, -1.05, 1.2)
    ax.plot([cmd[0]] * 2, [0, 1.25], "--", color=ROXO, lw=1.5)
    ax.text(cmd[0] + .03, 1.24, "centro de massa total", color=ROXO, fontsize=10)
    carro = ax.add_patch(Rectangle((0, .06), .4, .18, fc="#e0edf4", ec=AZUL, lw=2))
    rodas = [ax.add_patch(Circle((0, .05), .05, fc="white", ec=TINTA, lw=1.5)) for _ in range(2)]
    haste, = ax.plot([], [], color=TINTA, lw=5, solid_capstyle="round")
    G, = ax.plot([], [], "o", color=VERM, zorder=5)
    total, = ax.plot([], [], "D", color=ROXO, zorder=6)
    gr.plot(t, x, color=AZUL, label="carrinho")
    gr.plot(t, x + l * np.sin(phi), color=VERM, label="$G$ da haste")
    gr.plot(t, cm, "--", color=ROXO, label="total")
    linha = gr.axvline(0, color=TINTA, ls=":")
    gr.set(xlabel="Tempo (s)", title="Posição horizontal (m)")
    gr.legend(fontsize=9, loc="upper left")

    def quadro(i):
        i = min(i, len(t) - 1)
        c, s, z0 = np.cos(phi[i]), np.sin(phi[i]), .15
        carro.set_x(xd[i] - .2)
        for r, d in zip(rodas, (-.12, .12)):
            r.center = (xd[i] + d, .05)
        haste.set_data([xd[i], xd[i] + 2 * ld * s], [z0, z0 + 2 * ld * c])
        G.set_data([xd[i] + ld * s], [z0 + ld * c])
        total.set_data([cmd[i]], [z0 + m * ld * c / (m + M)])
        linha.set_xdata([t[i], t[i]])
    return video(fig, quadro, len(t) + 15)


def animar_duplo(t, ya, yb):
    fig, (ax, gr) = plt.subplots(1, 2, figsize=(11, 4.6))
    fig.subplots_adjust(left=.01, right=.97, bottom=.13, wspace=.12)
    cena(ax, (-2.2, 2.2), (-2.2, 1.5), "Largadas com 0,1° de diferença")
    dif = np.degrees(np.hypot(ya[0] - yb[0], ya[1] - yb[1]))
    gr.semilogy(t, dif, color=TINTA)
    gr.set(xlabel="Tempo (s)", title="Diferença entre os dois (°)")
    linha = gr.axvline(0, color=TINTA, ls=":")
    partes = []
    for y, cor in ((ya, AZUL), (yb, LARANJA)):
        p1 = np.array([np.sin(y[0]), -np.cos(y[0])])
        p2 = p1 + [np.sin(y[1]), -np.cos(y[1])]
        rastro, = ax.plot([], [], color=cor, lw=1, alpha=.5)
        barra, = ax.plot([], [], "o-", color=cor, lw=2.5, ms=9)
        partes.append((p1, p2, rastro, barra))
    ax.plot(0, 0, "o", color=TINTA, zorder=6)

    def quadro(i):
        for p1, p2, rastro, barra in partes:
            barra.set_data([0, p1[0, i], p2[0, i]], [0, p1[1, i], p2[1, i]])
            j = max(0, i - 30)
            rastro.set_data(p2[0, j:i + 1], p2[1, j:i + 1])
        linha.set_xdata([t[i], t[i]])
    return video(fig, quadro, len(t))
