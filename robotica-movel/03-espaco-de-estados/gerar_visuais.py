"""Anima o modelo analítico do episódio 3; não são imagens de simulador."""
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation, PillowWriter, FFMpegWriter
from matplotlib.patches import FancyBboxPatch

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "artigos" / "assets"
BLUE, ORANGE, GREEN, INK = "#1660b7", "#a34b12", "#0b725e", "#142944"

def run(anti_windup: bool):
    x = v = z = 0.0
    t, vel, integral, cut = [0.0], [0.0], [0.0], 0
    for n in range(2000):
        ref = 3.0 if n < 200 else 1.0
        e = ref - v
        raw = .1 * e + z
        u = min(.1, max(-.1, raw))
        cut += abs(raw) > .100000000001
        if not anti_windup or raw == u or (raw-u)*e < 0:
            z += .05 * .01 * e
        x += .01 * v
        v += .01 * (10*u-.5*v)
        t.append((n+1)*.01)
        vel.append(v)
        integral.append(z)
    last = max((i for i in range(201, len(t)) if abs(vel[i]-1) > .02), default=200)
    return t, vel, integral, (x, v, cut, last)

def diagram():
    fig = plt.figure(figsize=(12.8,7.2),facecolor="#f4f7fc")
    ax = fig.add_axes((0,0,1,1)); ax.set(xlim=(0,1),ylim=(0,1)); ax.axis("off")
    def label(x,y,s,size=19,color=INK,**kw):
        ax.text(x,y,s,fontsize=size,color=color,**kw)
    label(.06,.89,"Do torque à medida: onde entram A, B, C e D",27,weight="bold")
    label(.06,.82,"Bancada em linha reta   •   r = 5 cm    m efetiva = 2 kg    b = 1 N·s/m",15)
    for x, title, body, color in [
        (.06,"Entrada · u","Torque total\n+0,10 N·m",ORANGE),
        (.37,"Estado · s","Posição x  (m)\nVelocidade v  (m/s)",BLUE),
        (.68,"Saída · y","Régua virtual\ny = x",GREEN),
    ]:
        ax.add_patch(FancyBboxPatch((x,.45),.25,.26,boxstyle="round,pad=0.012",fc="white",ec=color,lw=2))
        label(x+.016,.644,title,20,color,weight="bold"); label(x+.016,.525,body,18,linespacing=1.5)
    for x,s in [(.337,"B"),(.647,"C")]:
        ax.annotate("",(x+.022,.57),(x-.022,.57),arrowprops={"arrowstyle":"->","lw":2,"color":INK})
        label(x,.60,s,16,ha="center",weight="bold")
    label(.06,.32,"A   O estado atual altera suas taxas:  ẋ = v;  v̇ recebe −0,5v.",17,BLUE)
    label(.06,.245,"B   +0,10 N·m acrescenta +1,0 m/s² à aceleração.",17,ORANGE)
    label(.06,.17,"C   [1  0] escolhe a posição.  D = 0: o torque não altera a régua na hora.",17,GREEN)
    label(.06,.075,"No PI do laboratório, trocamos a saída medida para velocidade: C = [0  1].",15)
    fig.savefig(OUT/"ep03-matrizes.png",dpi=100); plt.close(fig)

def curves():
    t, a, za, ma = run(False); _, b, zb, mb = run(True)
    assert ma[2:] == (400,1288) and mb[2:] == (200,1023)
    assert abs(ma[1]-1.000569)<5e-7 and abs(mb[1]-.999847)<5e-7
    fig, (ax, bx) = plt.subplots(2,1,figsize=(12.8,7.2),sharex=True,gridspec_kw={"height_ratios":[2,1]})
    fig.patch.set_facecolor("#f4f7fc")
    fig.subplots_adjust(top=.79,bottom=.12,left=.105,right=.97,hspace=.24)
    fig.text(.105,.91,"O que acontece quando a meta não cabe no motor?",fontsize=25,weight="bold",color=INK)
    fig.text(.105,.85,"Mesmo modelo e ganhos. Só muda a regra de atualização da integral.",fontsize=13,color=INK)
    for field in (ax,bx):
        field.set_xlim(0,20); field.grid(alpha=.18); field.axvspan(0,2,color=ORANGE,alpha=.09)
        field.axvline(2,color=INK,alpha=.45,ls=":")
    ax.plot([0,2,20],[3,1,1],drawstyle="steps-post",ls="--",lw=1.7,c=INK,label="Referência")
    ax.axhspan(.98,1.02,xmin=.1,color=GREEN,alpha=.18)
    ax.set(ylim=(0,3.25),ylabel="Velocidade (m/s)"); bx.set(ylim=(-.003,.25),ylabel="Integral (N·m)",xlabel="Tempo de simulação (s)")
    al,=ax.plot(t,a,lw=2.5,color=ORANGE,label="PI sem proteção")
    bl,=ax.plot(t,b,lw=2.5,color=BLUE,label="PI com anti-windup")
    ai,=bx.plot(t,za,lw=2.5,color=ORANGE); bi,=bx.plot(t,zb,lw=2.5,color=BLUE)
    ax.legend(loc="upper right",ncol=3,frameon=False,fontsize=10)
    for absolute, relative, colour, label_y in [(12.88,10.88,ORANGE,.53),(10.23,8.23,BLUE,.72)]:
        ax.annotate(f"{relative:.2f} s após a troca".replace(".",","),(absolute,1),
                    (absolute+.25,label_y),fontsize=10,color=colour,
                    arrowprops={"arrowstyle":"-","color":colour})
    fig.text(.105,.035,"Modelo analítico, não captura de simulador. Faixa de acomodação: 1,00 ± 0,02 m/s.",fontsize=12,color=INK)
    fig.savefig(OUT/"ep03-controle.png",dpi=100)
    def update(k):
        n = min(len(t),1+int(k/59*2000))
        for line, ys in zip((al,bl,ai,bi),(a,b,za,zb)):
            line.set_data(t[:n],ys[:n])
        return al,bl,ai,bi
    anim=FuncAnimation(fig,update,frames=[*range(60),*([59]*15)],blit=True)
    anim.save(OUT/"ep03-anti-windup.gif",writer=PillowWriter(fps=10),dpi=65)
    anim.save(OUT/"ep03-anti-windup.mp4",writer=FFMpegWriter(fps=10,codec="libx264",extra_args=["-pix_fmt","yuv420p","-crf","14","-movflags","+faststart"]),dpi=100)
    plt.close(fig)

if __name__=="__main__":
    diagram()
    curves()
