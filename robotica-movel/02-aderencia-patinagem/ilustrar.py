"""Figuras do capítulo 02. Executar: python ilustrar.py (matplotlib e pillow)."""
from pathlib import Path
import math
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, FancyBboxPatch
from matplotlib.animation import FuncAnimation, PillowWriter

OUT = Path(__file__).resolve().parents[1] / "artigos" / "assets"
INK, MUTED = "#12263a", "#415869"
BG, CARD = "#eaf1f2", "#ffffff"
TEAL, ORANGE, GOLD, PURPLE = "#087f83", "#b14525", "#ffcb58", "#633ca0"
plt.rcParams.update({"font.family": "DejaVu Sans", "text.color": INK, "svg.fonttype": "none"})


def canvas(title, subtitle):
    fig, ax = plt.subplots(figsize=(12, 6.5), dpi=120, facecolor=BG)
    fig.subplots_adjust(left=0, right=1, top=1, bottom=0)
    ax.set(xlim=(0, 12), ylim=(0, 6.5), aspect="equal")
    ax.axis("off")
    ax.text(.45, 6.02, title, fontsize=26, weight="bold")
    ax.text(.47, 5.62, subtitle, fontsize=11.5, color=MUTED)
    return fig, ax


def box(ax, x, y, w, h, fc=CARD, ec="none", z=1):
    p = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=.02,rounding_size=.15",
                       facecolor=fc, edgecolor=ec, zorder=z)
    ax.add_patch(p)
    return p


def arrow(ax, a, b, color, z=4):
    ax.annotate("", b, a, arrowprops={"arrowstyle": "-|>", "color": color,
                "lw": 2.6, "mutation_scale": 15}, zorder=z)


def diagram():
    fig, ax = canvas("Quanto o chão aguenta?", "ROBÓTICA MÓVEL DO ZERO  /  02     •     ADERÊNCIA E PATINAGEM")
    box(ax,.43,1.25,6.34,4.02)
    box(ax,7.0,1.25,4.55,4.02)
    ax.text(.72,4.85,"01  Forças no carrinho • vista lateral",fontsize=14,weight="bold")
    ax.plot([.92,6.30],[2.19,2.19],color="#96aab2",lw=2,zorder=2)
    box(ax,1.65,2.72,3.80,.49,GOLD,INK,3)
    ax.add_patch(Circle((2.04,2.60),.40,fc=INK,ec=INK,zorder=3))
    ax.add_patch(Circle((2.04,2.60),.17,fc="#adc1ca",ec="none",zorder=4))
    ax.add_patch(Circle((5.00,2.36),.16,fc="#acc4cb",ec=INK,zorder=3))
    ax.plot([5,5],[2.5,2.72],color=INK,lw=2,zorder=3)
    ax.scatter([3.48],[3.02],color=PURPLE,s=38,zorder=6)
    arrow(ax,(3.48,3.02),(3.48,2.25),PURPLE,6)
    ax.text(3.62,2.38,"peso mg",color=PURPLE,fontsize=10,zorder=6)
    arrow(ax,(2.04,2.20),(2.04,3.81),TEAL)
    arrow(ax,(5.00,2.20),(5.00,3.45),TEAL)
    ax.text(1.18,4.02,"N das rodas motrizes",color=TEAL,fontsize=10,weight="bold")
    ax.text(4.55,3.63,"N do rodízio",color=TEAL,fontsize=10,weight="bold")
    arrow(ax,(2.04,2.19),(3.28,2.19),ORANGE)
    ax.text(1.97,1.70,"Tração do chão →",color=ORANGE,fontsize=11,weight="bold")
    ax.text(4.45,1.70,"Frente do robô →",color=MUTED,fontsize=10)
    ax.text(7.31,4.85,"02  Mesmo pedido: 4 N de tração",fontsize=13.3,weight="bold")
    ax.text(7.31,4.37,"Limite = μ × N das rodas motrizes",fontsize=11.3)
    ax.text(7.31,4.00,"Neste exemplo, N = 12 N nos dois pisos.",fontsize=10,color=MUTED)
    for y,mu,cap,c,label in [(3.28,"0,50",6,TEAL,"4 N cabem"),(2.25,"0,25",3,ORANGE,"4 N excedem o limite")]:
        ax.text(7.31,y+.23,f"μ = {mu}    •    limite de {cap} N",fontsize=10, weight="bold")
        ax.plot([7.36,7.36+cap*.46],[y,y], solid_capstyle="round",lw=10,color=c,zorder=2)
        ax.plot([7.36+4*.46]*2,[y-.14,y+.14],lw=2,color=INK,zorder=3)
        ax.text(7.31,y-.40,label,fontsize=10,color=c)
    ax.text(.50,.68,"A força normal aponta para cima. A tração é paralela ao piso e só existe até o limite do contato.",fontsize=11,color=MUTED)
    fig.savefig(OUT/"ep02-corpo-livre-e-aderencia.png",dpi=120,facecolor=BG)
    plt.close(fig)


def animation():
    fig, ax = canvas("A roda girou. O carrinho andou?", "ANIMAÇÃO DIDÁTICA     •     Mesma velocidade na borda da roda; avanços diferentes.")
    configs = [(3.14,"Rolamento ideal",.35,TEAL),(1.21,"Roda patinando",.12,ORANGE)]
    dynamic=[]
    for y,title,v,c in configs:
        box(ax,.43,y,11.12,1.72)
        ax.text(.73,y+1.36,title,fontsize=14,weight="bold",color=c)
        ax.text(.73,y+.91,"r·ω = 0,35 m/s",fontsize=10.5)
        ax.text(.73,y+.58,f"vₓ = {v:.2f} m/s".replace(".",","),fontsize=10.5)
        ax.text(.73,y+.24,f"r·ω − vₓ = {.35-v:.2f} m/s".replace(".",","),fontsize=9.5,color=c)
        ax.plot([3.80,10.98],[y+.36,y+.36],color="#b4c1c6",lw=2)
        for i in range(8):
            xx=3.91+i
            ax.plot([xx,xx],[y+.36,y+.30],color="#b4c1c6",lw=1)
        for i in (0,2,4,6):
            ax.text(3.91+i,y+.12,f"{i/8:.2f} m".replace(".",","),ha="center",fontsize=7.8,color=MUTED)
        cart=box(ax,3.91-.34,y+.64,.68,.36,GOLD,INK,3)
        wheel=Circle((3.91,y+.58),.22,fc=INK,zorder=4)
        ax.add_patch(wheel)
        spoke,=ax.plot([],[],color="#e8fcff",lw=2.8,zorder=5)
        active,=ax.plot([],[],lw=4,color=c,zorder=3,alpha=.85)
        dynamic.append((y,v,cart,wheel,spoke,active))
    timer=ax.text(10.95,5.61,"",ha="right",fontsize=10.5,color=MUTED)
    ax.text(.47,.68,"Valores ilustrativos. No laboratório, vₓ vem da pose do chassi, não dos encoders.",fontsize=11,color=MUTED)
    def frame(i):
        t=min(2, i/15)
        timer.set_text(f"t = {t:.2f} s".replace(".",","))
        theta=-7*t
        for y,v,cart,wheel,spoke,active in dynamic:
            x=3.91+8*v*t
            cart.set_x(x-.34)
            wheel.center=x,y+.58
            spoke.set_data([x,x+.17*math.cos(theta)],[y+.58,y+.58+.17*math.sin(theta)])
            active.set_data([3.91,x],[y+.36,y+.36])
    a=FuncAnimation(fig,frame,frames=43,interval=67,repeat=True)
    a.save(OUT/"ep02-rolamento-e-patinagem.gif",writer=PillowWriter(fps=15),dpi=85)
    frame(30)
    fig.savefig(OUT/"ep02-rolamento-e-patinagem.png",dpi=120,facecolor=BG)
    plt.close(fig)

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    diagram()
    animation()

def resultados():
    import csv
    csv_path = Path(__file__).with_name("medicoes-patinagem.csv")
    with csv_path.open() as f:
        dados = list(csv.DictReader(f))
    fig, axes = plt.subplots(1, 2, figsize=(12, 5.8), dpi=120, facecolor=BG, sharey=True)
    fig.subplots_adjust(left=.09, right=.965, bottom=.2, top=.71, wspace=.14)
    fig.text(.065,.89,"Mesmo torque. Dois movimentos bem diferentes.",fontsize=23,weight="bold")
    fig.text(.066,.815,"MuJoCo • 0,10 N·m por roda • velocidade da roda esquerda e do seu centro medido pela pose",fontsize=11,color=MUTED)
    for ax,piso,mu in zip(axes,("aderente","liso"),("0,80","0,05")):
        rec = [r for r in dados if r["piso"]==piso and r["roda"]=="esquerda"]
        ts = [float(r["t_s"]) for r in rec]
        ax.axvspan(.2,1,color="#eaf1f2",zorder=0)
        for key,label,color,style in [("periferia_m_s","Borda da roda  r·ω",ORANGE,"-"),("centro_m_s","Centro (pose)  vₓ",TEAL,"--")]:
            ax.plot(ts,[float(r[key]) for r in rec],ls=style,color=color,label=label,lw=2.1)
        ax.set(title=f"Piso {piso}   |   μ = {mu}",ylim=(0,1.2),xlim=(0,1.01),xlabel="Tempo sob torque (s)")
        ax.grid(axis="y",alpha=.25)
        ax.spines[["right","top"]].set_visible(False)
        ax.set_xticks([0,.2,.4,.6,.8,1],["0","0,2","0,4","0,6","0,8","1"])
        ax.set_yticks([0,.3,.6,.9,1.2],["0","0,3","0,6","0,9","1,2"])
    axes[0].set_ylabel("Velocidade (m/s)")
    fig.legend(*axes[0].get_legend_handles_labels(),loc="lower center",bbox_to_anchor=(.52,.072),ncol=2,frameon=False)
    fig.text(.065,.043,"A faixa sombreada marca a janela das médias (0,20–1,00 s). O ensaio é em simulação, sem braço.",fontsize=9,color=MUTED)
    fig.savefig(OUT/"ep02-mujoco-medicoes.png",dpi=120,facecolor=BG)
    plt.close(fig)

if __name__ == "__main__":
    resultados()
