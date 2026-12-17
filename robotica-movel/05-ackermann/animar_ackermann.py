"""Diagramas cinemáticos; não são capturas dos simuladores."""
import math as m
from io import BytesIO
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import Polygon
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "assets"
L, b, v = .60, .30, .20
delta = m.radians(30)
R = L / m.tan(delta)
de = m.atan2(L, R-b/2)
dd = m.atan2(L, R+b/2)
BG, TEXT, MUTED, TEAL, ORANGE, BLUE = "#101c2a", "#f1f6fa", "#afc3d2", "#64e3c1", "#ffb763", "#82b8ff"
plt.rcParams.update({"font.family":"DejaVu Sans", "text.color":TEXT, "axes.facecolor":BG, "figure.facecolor":BG})
def box(ax, x,y,yaw, inner, outer):
    def tr(xy):
        c,s=np.cos(yaw),np.sin(yaw)
        return np.asarray(xy)@np.array([[c,s],[-s,c]])+[x,y]
    body=[(-.088,-.12),(.70,-.12),(.70,.12),(-.088,.12)]
    ax.add_patch(Polygon(tr(body),closed=True,facecolor="#263a51",edgecolor="#6687a4",linewidth=1.5))
    for j,d,color in [(b/2,inner,TEAL),(-b/2,outer,ORANGE)]:
        for i,ang,col in [(0,0,"#a7bacd"),(L,d,color)]:
            wheel=np.array([[-.055,-.019],[.055,-.019],[.055,.019],[-.055,.019]])
            c,s=np.cos(ang),np.sin(ang)
            pts=tr(wheel@np.array([[c,s],[-s,c]])+[i,j])
            ax.add_patch(Polygon(pts,closed=True,facecolor=col,edgecolor=BG,linewidth=1))
    ax.plot(*tr([[0,0]])[0], marker='o',color=BLUE,ms=6,zorder=9)
def fig(title, sub):
    f=plt.figure(figsize=(12.8,7.2),dpi=100)
    f.text(.065,.925,"ROBÓTICA MÓVEL DO ZERO     /     EPISÓDIO 05",fontsize=12,color=TEAL,weight="bold")
    f.text(.065,.851,title,fontsize=30,weight="bold")
    f.text(.065,.796,sub,fontsize=13,color=MUTED)
    return f
def label(ax,x,y,s,color=TEXT,**kw):
    ax.text(x,y,s,fontsize=11,color=color,**kw)
def geom():
    f=fig("Quatro rodas, dois ângulos de direção","Vista de cima • giro à esquerda • modelo ideal, sem derrapagem")
    ax=f.add_axes([.06,.085,.53,.66]); ax.set(xlim=(-.24,.96),ylim=(-.31,1.23)); ax.set_aspect("equal");ax.axis("off")
    box(ax,0,0,0,de,dd)
    for px,py,c in [(L,b/2,TEAL),(L,-b/2,ORANGE),(0,0,BLUE)]:
        ax.plot([0,px],[R,py],ls="--",color=c,lw=1.35,alpha=.75)
    ax.scatter(0,R,s=60,color=TEAL,zorder=8)
    label(ax,.05,R+.033,"Centro instantâneo de giro",TEAL)
    label(ax,.655,.22,"34,0° interna",TEAL)
    label(ax,.655,-.24,"26,8° externa",ORANGE)
    ax.annotate("",xy=(.6,-.267),xytext=(0,-.267),arrowprops=dict(arrowstyle="<->",color=MUTED))
    label(ax,.30,-.312,"L = 0,60 m",MUTED,ha="center")
    label(ax,-.175,.53,"R",BLUE,weight="bold")
    label(ax,-.208,.21,"Traseira",MUTED)
    ax.annotate("",xy=(.86,.57),xytext=(.65,.57),arrowprops=dict(arrowstyle="->",color=MUTED))
    label(ax,.885,.553,"+x",MUTED)
    ax.annotate("",xy=(.65,.75),xytext=(.65,.57),arrowprops=dict(arrowstyle="->",color=MUTED))
    label(ax,.604,.78,"+y",MUTED)
    ax.annotate("",xy=(-.15,.15),xytext=(-.15,-.15),arrowprops=dict(arrowstyle="<->",color=MUTED))
    label(ax,-.194,-.009,"b",MUTED)
    lines=[("A entrada é um ângulo virtual",TEXT,18),("δ = 30°  •  bitola b = 0,30 m",MUTED,15),("R = L / tan(δ) ≈ 1,039 m",BLUE,17),("A interna segue um círculo menor",TEAL,16),("tan(δE) = L / (R − b/2)",TEAL,16),("A externa segue um círculo maior",ORANGE,16),("tan(δD) = L / (R + b/2)",ORANGE,16)]
    for i,(t,c,sz) in enumerate(lines):
        f.text(.595,.67-i*.079,t,color=c,fontsize=sz,weight="bold" if i%3==0 else "normal")
    f.savefig(OUT/"ep05-geometria.png");plt.close(f)
def matrix():
    f=fig("Onde o carro entra nas matrizes?","Linearização cinemática em reta  •  θ₀ = δ₀ = 0  •  v₀ = 0,20 m/s")
    xs=[.075,.24,.40,.595,.77,.915]
    headers=[("Taxa",MUTED),("Δx",BLUE),("Δy",BLUE),("Δθ",TEAL),("Δv",ORANGE),("Δδ",ORANGE)]
    vals=[["Δẋ","0","0","0","1","0"],["Δẏ","0","0","0,20","0","0"],["Δθ̇","0","0","0","0","0,333"]]
    for i,(h,c) in enumerate(headers): f.text(xs[i],.591,h,color=c,fontsize=19,ha="center",weight="bold")
    f.text(.348,.68,"A   /   estado",color=TEAL,ha="center",fontsize=20,weight="bold")
    f.text(.839,.68,"B   /   entradas",color=ORANGE,ha="center",fontsize=20,weight="bold")
    for k,x in enumerate(vals):
        f.add_artist(plt.Rectangle((.04,.48-k*.097),.92,.081,facecolor="#1c3044" if k%2==0 else "#172737",transform=f.transFigure))
        for i,val in enumerate(x): f.text(xs[i],.509-k*.097,val,color=(TEXT if val!="0" else MUTED),fontsize=20,ha="center")
    f.text(.069,.24,"A: a 0,20 m/s, um pequeno desvio de rumo produz velocidade lateral no mundo.",fontsize=15,color=TEAL)
    f.text(.069,.18,"B: v₀/L = 0,333; virar a direção muda a taxa de giro enquanto o carro anda.",fontsize=15,color=ORANGE)
    f.text(.069,.10,"Saída ideal é a pose: C = I₃ e D = 0₃×₂. O modelo foi linearizado perto de uma reta.",fontsize=13,color=MUTED)
    f.savefig(OUT/"ep05-matrizes.png");plt.close(f)
def viewport(f,rect):
    ax=f.add_axes(rect);ax.set(xlim=(-.12,1.32),ylim=(-.26,1.12));ax.set_aspect("equal");ax.set_xticks(np.arange(0,1.31,.20));ax.set_yticks(np.arange(0,1.11,.20))
    ax.tick_params(colors=MUTED,labelsize=9,length=0);ax.grid(color="#253b50")
    for s in ax.spines.values(): s.set_visible(False)
    ax.set_axisbelow(True); return ax
def frames():
    seq=[];ts=np.linspace(0,3,61); th=v*ts/R
    for i,t in enumerate(ts):
        f=fig("Mesma velocidade, trajetórias diferentes","Vista superior  •  ponto azul: centro do eixo traseiro  •  linhas: trajetória ideal")
        for rect,curved,caption in [([.06,.204,.415,.52],False,"01   /   RETA"),([.53,.204,.415,.52],True,"02   /   CURVA À ESQUERDA")]:
            ax=viewport(f,rect)
            xx,yy=(R*np.sin(th),R*(1-np.cos(th))) if curved else (v*ts,ts*0)
            ax.plot(xx,yy,ls="--",color=MUTED,alpha=.35)
            ax.plot(xx[:i+1],yy[:i+1],color=BLUE,lw=2.2)
            ax.set_title(caption,color=TEAL if curved else MUTED,fontsize=12,pad=10,weight="bold")
            box(ax,xx[i],yy[i],th[i] if curved else 0,de if curved else 0,dd if curved else 0)
        f.text(.115,.155,f"δ = 0°     •     x = {v*t*100:04.1f} cm".replace(".",","),fontsize=15,color=BLUE)
        f.text(.592,.155,f"δ = 30°     •     rumo = {m.degrees(th[i]):04.1f}°".replace(".",","),fontsize=15,color=TEAL)
        f.text(.115,.079,f"t = {t:.2f} s".replace(".",","),fontsize=14,color=MUTED)
        f.text(.592,.079,"E: 34,0°  •  D: 26,8°",fontsize=14,color=ORANGE)
        buf=BytesIO();f.savefig(buf,format="png");plt.close(f);buf.seek(0);seq.append(Image.open(buf).convert("RGB"))
    seq[0].save(OUT/"ep05-reta-e-curva.gif",save_all=True,append_images=seq[1:],duration=[65]*60+[1300],loop=0,optimize=True)
if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    geom();matrix();frames()
