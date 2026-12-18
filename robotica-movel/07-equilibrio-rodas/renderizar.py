"""Figuras do modelo reduzido. Não é render de simulador de contato."""
import argparse, csv
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation, PillowWriter
from matplotlib.lines import Line2D
from matplotlib.patches import Circle, Polygon

BG="#101c2d"; INK="#f4f7fc"; MUTED="#c2cddd"; GRID="#33475e"
TEAL="#59d5c5"; AMBER="#ffc572"; BLUE="#82aeff"
plt.rcParams.update({"font.family":"DejaVu Sans","text.color":INK,"axes.labelcolor":INK,
                     "xtick.color":MUTED,"ytick.color":MUTED,"axes.edgecolor":GRID})

def make_leg(out):
    fig, (ax,math)=plt.subplots(1,2,figsize=(12,6), gridspec_kw={"width_ratios":[1.05,1.25]},facecolor=BG)
    fig.subplots_adjust(left=.05,right=.98,bottom=.08,top=.80,wspace=.15)
    fig.text(.06,.92,"A MESMA CINEMÁTICA 2R, AGORA NA PERNA",fontsize=24,weight="bold")
    fig.text(.06,.855,"Vista lateral • duas pernas iguais se sobrepõem • medidas em centímetros", color=MUTED,fontsize=13)
    for a in (ax,math):a.set_axis_off()
    ax.set_xlim(-14,15);ax.set_ylim(-30,7);ax.set_aspect("equal")
    ax.plot([0,0], [0,-24],":",lw=3,color=MUTED)
    ax.add_patch(Circle((0,-24),2.3,fc="none",ec=MUTED,ls=":",lw=2))
    ax.plot([0,6], [0,-10.3923],color=TEAL,lw=8,solid_capstyle="round")
    ax.plot([6,0], [-10.3923,-20.7846],color=BLUE,lw=8,solid_capstyle="round")
    for x,z in [(0,0),(6,-10.3923),(0,-20.7846)]: ax.add_patch(Circle((x,z),.53,color=INK,zorder=4))
    ax.add_patch(Circle((0,-20.7846),2.3,fc="none",ec=BLUE,lw=2.3))
    ax.annotate("",xy=(12,-20.78),xytext=(12,0),arrowprops={"arrowstyle":"<->","color":AMBER})
    ax.text(12.6,-10.39,"20,78",rotation=90,ha="left",va="center",color=AMBER,fontsize=13)
    ax.annotate("+z", (0,5.7),(0,1),arrowprops={"arrowstyle":"->","color":INK},ha="center")
    ax.annotate("+x", (8.0,0),(1,0),arrowprops={"arrowstyle":"->","color":INK},va="center")
    ax.text(-11,-2,"quadril",fontsize=13);ax.text(7,-11,"joelho",fontsize=13)
    ax.text(-13,-20,"eixo da roda",fontsize=13); ax.text(-13,-29,"··· perna esticada",color=MUTED,fontsize=11)
    math.text(.0,.90,"1   Gire no quadril; avance L₁",color=TEAL,fontsize=16,weight="bold")
    math.text(.0,.78,"2   Gire no joelho; avance L₂",color=BLUE,fontsize=16,weight="bold")
    math.text(.0,.60,"pₓ = L₁ cos q₁ + L₂ cos(q₁ + q₂)",fontsize=15)
    math.text(.0,.47,"p_z = L₁ sen q₁ + L₂ sen(q₁ + q₂)",fontsize=15)
    math.text(.0,.27,"Esticada (−90°, 0°):   (0; −24,00)",fontsize=14,color=MUTED)
    math.text(.0,.14,"Dobrada (−60°, −60°): (0; −20,78)",fontsize=14,color=AMBER)
    fig.savefig(out/"ep07-perna-2r.png",dpi=120,facecolor=BG);plt.close(fig)

def animate(source,out):
    ds={}
    with source.open() as fh:
        for r in csv.DictReader(fh):
            if r["caso"] in ("pd","lqr"):
                ds.setdefault(r["caso"],[]).append([float(r[k]) for k in ("t_s","x_m","v_m_s","theta_rad")])
    ds={k:np.array(v) for k,v in ds.items()}
    fig=plt.figure(figsize=(12,7),facecolor=BG)
    g=fig.add_gridspec(2,2,left=.075,right=.96,top=.80,bottom=.14,hspace=.43,wspace=.32)
    fig.text(.075,.93,"EM PÉ NÃO SIGNIFICA PARADO",fontsize=27,weight="bold")
    t=fig.text(.96,.94,"t = 0,00 s",fontsize=15,ha="right",color=INK)
    fig.text(.075,.875,"Modelo reduzido • mesma inclinação inicial de 2,86° • limite de ±2 m/s²",fontsize=13,color=MUTED)
    fig.text(.075,.043,"Ilustração do modelo matemático, não captura do MuJoCo ou do Gazebo.",color=MUTED,fontsize=11)
    controls={}
    for j,(key,label,color) in enumerate([("pd","PD SÓ DE INCLINAÇÃO",AMBER),("lqr","LQR COM ESTADO COMPLETO",TEAL)]):
        ax=fig.add_subplot(g[0,j]);ax.set(xlim=(-25,112),ylim=(-5,86),aspect="equal");ax.axis("off")
        ax.set_title(label,color=color,fontsize=15,weight="bold",loc="left",pad=10)
        ax.axhline(0,color=GRID,lw=2);ax.axvline(0,ymin=.07,ymax=.75,ls=":",color=MUTED)
        ax.text(0,-4,"início",ha="center",va="top",color=MUTED,fontsize=10)
        wheel=Circle((0,5),5,edgecolor=color,facecolor=BG,lw=2);ax.add_patch(wheel)
        leg,=ax.plot([0,0],[4,28],lw=4,color=color)
        body=Polygon([(0,0)]*4,fc=color,ec=INK,lw=1.0);ax.add_patch(body)
        msg=ax.text(107,83,"",ha="right",va="top",fontsize=10,color=INK)
        controls[key]=(wheel,leg,body,msg)
    charts={}
    for j,(column,subject,yscale) in enumerate([(3,"Inclinação (°)",180/np.pi),(1,"Posição da base (cm)",100)]):
        ax=fig.add_subplot(g[1,j],facecolor=BG); ax.set(xlim=(0,5),xlabel="Tempo (s)",ylabel=subject)
        ax.grid(alpha=.5,color=GRID);ax.axhline(0,color=MUTED,lw=.7)
        plots={}
        for key,color in [("pd",AMBER),("lqr",TEAL)]:
            d=ds[key]; ax.plot(d[:,0],d[:,column]*yscale,color=color,alpha=.35)
            plots[key],=ax.plot([],[],color=color,lw=2.2,label=key.upper())
        ax.legend(loc="upper right",labelcolor=INK,facecolor=BG,edgecolor=GRID,fontsize=9)
        charts[column]=(plots,yscale)
    def draw(k):
        for key,(wheel,leg,body,msg) in controls.items():
            d=ds[key]; now,x,v,q=d[k];x*=100
            wheel.center=(x,5)
            rotation=np.array([[np.cos(q),np.sin(q)],[-np.sin(q),np.cos(q)]])
            leg.set_data(*((np.array([[0,5],[0,11],[5,19],[0,28]])-np.array([0,5]))@rotation.T+np.array([x,5])).T)
            body.set_xy((np.array([[-8,28],[8,28],[8,53],[-8,53]])-np.array([0,5]))@rotation.T+np.array([x,5]))
            m=f"x = {x:+.2f} cm\nv = {v*100:+.2f} cm/s\nθ = {np.degrees(q):+.2f}°"
            msg.set_text(m.replace(".",","))
            for col,(lines,scale) in charts.items():
                lines[key].set_data(d[:k+1,0],d[:k+1,col]*scale)
        t.set_text(f"t = {now:.2f} s".replace(".",","))
    draw(500)
    fig.savefig(out/"ep07-em-pe-conclusao.png",dpi=115,facecolor=BG)
    frames=list(range(0,501,10))+[500]*12
    FuncAnimation(fig,draw,frames=frames,interval=90).save(out/"ep07-em-pe-ou-parado.gif",writer=PillowWriter(fps=11),dpi=90)
    plt.close(fig)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--csv",type=Path)
    p.add_argument("--out",type=Path,default=Path(__file__).with_name("assets"))
    a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True);make_leg(a.out)
    if a.csv:animate(a.csv,a.out)
