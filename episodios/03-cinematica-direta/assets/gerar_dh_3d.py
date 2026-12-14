"""Desenho projetado de coordenadas 3D; execute com NumPy, Pillow e DejaVu Sans."""
import math
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent
sys.path.insert(0, str(OUT.parent))
from cinematica import dh

BG, PANEL, FG, MUTED = "#101d31", "#182a44", "#f3f7ff", "#abc1dc"
GRID = "#304764"
CORES = ("#63d8ff", "#ffcf72", "#80edbd", "#d5b7ff")
NOMES = ("θ", "d", "a", "α")
DESCRICOES = ("Gire em torno de z₀", "Suba ao longo de z₀",
              "Avance ao longo de x₁", "Torça em torno de x₁")
FINAL = (35, .10, .30, 55)


def fonte(n, bold=False):
    return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf", n)


def quadro(q, d, a, al, etapa=None):
    im = Image.new("RGB", (1152, 650), BG)
    draw = ImageDraw.Draw(im)

    def t(x, y, txt, n=22, cor=FG, bold=False, anchor=None):
        draw.text((x,y),txt,fill=cor,font=fonte(n,bold),anchor=anchor)

    def pill(x, y, txt, cor, n=20):
        box=draw.textbbox((x,y),txt,font=fonte(n,True),anchor="mm")
        draw.rounded_rectangle((box[0]-9,box[1]-5,box[2]+9,box[3]+5),radius=9,fill=BG)
        t(x,y,txt,n,cor,True,"mm")

    def proj(p):
        x,y,z=p
        return (191+610*(.92*x-.54*y),400+610*(.22*x+.41*y-.94*z))

    def seg(p1,p2,c,w=2):
        draw.line((proj(p1),proj(p2)),fill=c,width=w)

    def curva(pontos,c,w=3):
        xy=[proj(p) for p in pontos]
        draw.line(xy,fill=c,width=w)
        return xy

    def seta(xy,c,w=3):
        x,y=xy[-1]
        k=next((p for p in reversed(xy[:-1]) if math.dist(p,xy[-1])>3),None)
        if k is None:
            return
        ang=math.atan2(y-k[1],x-k[0])
        draw.line(xy,fill=c,width=w)
        size=11
        draw.polygon([(x,y)]+[(x-size*math.cos(ang+s),y-size*math.sin(ang+s))
                              for s in (-.40,.40)],fill=c)

    def dot(p,col,r=5):
        x,y=proj(p)
        draw.ellipse((x-r,y-r,x+r,y+r),fill=col)

    theta,alpha=np.deg2rad([q,al])
    z0=np.array([0.,0.,1.])
    x0=np.array([1.,0.,0.])
    y0=np.array([0.,1.,0.])
    O=np.zeros(3)
    M=dh(theta,d,a,alpha)
    p=M[:3,3]
    xx,yy,zz=M[:3,:3].T
    h=d*z0
    y_antes=np.cross(z0,xx)

    t(32,22,"ROBÓTICA DO ZERO  /  03  /  DENAVIT–HARTENBERG CLÁSSICO",18,CORES[0],True)
    t(32,55,"Do elo em 3D à matriz 4×4",40,FG,True)
    t(33,111,"A = Rz(θ) · Tz(d) · Tx(a) · Rx(α)",25,MUTED)

    for box in [(32,157,536,548),(554,157,1120,548)]:
        draw.rounded_rectangle(box,radius=17,fill=PANEL)
    t(51,172,"1. Eixos, deslocamentos e giros",22,FG,True)
    t(574,172,"2. Células que cada medida preenche",22,FG,True)

    for u in np.arange(-.10,.401,.10):
        seg((u,-.06,0),(u,.20,0),GRID)
    for v in np.arange(0,.201,.05):
        seg((-.10,v,0),(.40,v,0),GRID)

    for v,label,off in [(.39*x0,"x₀",(17,0)),(.19*y0,"y₀",(-15,7)),(.29*z0,"z₀",(-10,-12))]:
        axis=[proj(O),proj(v)]
        seta(axis,MUTED)
        pill(axis[-1][0]+off[0],axis[-1][1]+off[1],label,MUTED)

    # d move a origem ao longo de z0; a move o elo na direção do novo x.
    seg(O,h,CORES[1],7)
    seg(h,p,CORES[2],8)
    if d>.012:
        dx,dy=proj(h/2)
        pill(dx-36,dy,"d",CORES[1])
    if a>.032:
        ax,ay=proj((h+p)/2)
        draw.line(((ax,ay),(ax+57,ay-36)),fill=CORES[2],width=2)
        pill(ax+62,ay-40,"a",CORES[2])
    if q>1:
        xy=curva([.115*np.array([np.cos(u),np.sin(u),0])
                  for u in np.linspace(0,theta,28)],CORES[0],4)
        seta(xy,CORES[0],4)
        mid=xy[len(xy)//2]
        draw.line((mid,(mid[0]+1,mid[1]+43)),fill=CORES[0],width=2)
        pill(mid[0]+1,mid[1]+48,"θ",CORES[0])
    if al>1:
        xy=curva([p+.12*(y_antes*np.cos(u)+z0*np.sin(u))
                  for u in np.linspace(0,alpha,28)],CORES[3],4)
        seta(xy,CORES[3],4)
        mid=xy[len(xy)//2]
        draw.line((mid,(113,314)),fill=CORES[3],width=2)
        pill(106,309,"α",CORES[3])
    if a>.03 or d>.02:
        for v,label,col,off in [(xx,"x₁",CORES[2],(17,7)),
                                 (yy,"y₁",FG,(-13,7)),
                                 (zz,"z₁",CORES[3],(14,-9))]:
            xy=[proj(p),proj(p+.155*v)]
            seta(xy,col,3)
            pill(xy[-1][0]+off[0],xy[-1][1]+off[1],label,col)
        dot(h,CORES[1]); dot(p,FG)
        px,py=proj(p)
        pill(px+16,py+20,"O₁",FG,17)
    dot(O,CORES[0])
    ox,oy=proj(O)
    pill(ox-22,oy+17,"O₀",CORES[0],17)

    linhas=(("cθ","−sθ cα","sθ sα","a cθ"),
            ("sθ","cθ cα","−cθ sα","a sθ"),
            ("0","sα","cα","d"),
            ("0","0","0","1"))
    depend=(((0,),(0,3),(0,3),(0,2)),
            ((0,),(0,3),(0,3),(0,2)),
            ((),(3,),(3,),(1,)),((),(),(),()))
    xs=(625,751,876,1032)
    t(746,220,"rotação 3×3",17,MUTED,True,"mm")
    t(1032,220,"posição (m)",17,MUTED,True,"mm")
    for i,row in enumerate(linhas):
        for j,v in enumerate(row):
            cx,cy=xs[j],267+51*i
            dep=depend[i][j]
            alto=etapa in dep
            if j==3 or alto:
                draw.rounded_rectangle((cx-59,cy-21,cx+59,cy+21),7,
                    fill=BG,outline=CORES[etapa] if alto else GRID,width=2 if alto else 1)
            pos=cx
            if etapa is None and dep:
                for k,kcor in enumerate(dep):
                    dx=cx+(k-(len(dep)-1)/2)*11
                    draw.ellipse((dx-3,cy+17,dx+3,cy+23),fill=CORES[kcor])
            t(pos,cy,v,25,CORES[etapa] if alto else (FG if dep else MUTED),True,"mm")
    t(578,484,"c = cos  •  s = sen  •  ângulos em graus no desenho",18,MUTED)
    vals=[f"{v:.3f}".replace(".",",") for v in p]
    t(578,512,"O₁ = ("+"; ".join(vals)+") m",20,FG,True)

    labels=(f"θ = {q:.0f}°",f"d = {100*d:.0f} cm",f"a = {100*a:.0f} cm",f"α = {al:.0f}°")
    for i,(c,l) in enumerate(zip(CORES,labels)):
        x=33+276*i
        draw.rounded_rectangle((x,566,x+261,607),9,fill=PANEL,outline=c,width=2)
        t(x+130,586,l,22,c,True,"mm")
    if etapa is None:
        t(34,618,"Cada ponto colorido marca qual medida aparece naquela célula.",18,MUTED)
    else:
        t(34,618,f"Passo {etapa+1}/4  ·  {DESCRICOES[etapa]}",18,CORES[etapa],True)
    return im


if __name__ == "__main__":
    quadro(*FINAL).save(OUT/"dh-classico-3d.png",optimize=True)
    gifs=[]
    durations=[]
    for etapa,alvo in enumerate(FINAL):
        for i in range(9):
            frac=(1-math.cos(math.pi*i/8))/2
            params=[v if j<etapa else (alvo*frac if j==etapa else 0)
                    for j,v in enumerate(FINAL)]
            gifs.append(quadro(*params,etapa=etapa).quantize(colors=64,dither=Image.Dither.NONE))
            durations.append(660 if i==8 else 150)
    gifs.append(quadro(*FINAL).quantize(colors=64,dither=Image.Dither.NONE))
    durations.append(1450)
    gifs[0].save(OUT/"dh-classico-3d.gif",save_all=True,append_images=gifs[1:],
                 duration=durations,loop=0,optimize=True,disposal=1)
