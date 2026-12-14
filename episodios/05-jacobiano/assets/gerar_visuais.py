"""Reproduz as figuras do episódio com Pillow, NumPy e DejaVu Sans."""
from pathlib import Path
import math
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT=Path(__file__).resolve().parent
sys.path.insert(0,str(OUT.parent))
from jacobiano import direta,jacobiano,L1

BG,PANEL,GRID,FG,MUTED="#101d31","#182a44","#334967","#f3f7ff","#aebfd5"
BLUE,PURPLE,AMBER,GREEN="#67daff","#d8b3ff","#ffd078","#92ecc4"


def tela(titulo,sub):
    im=Image.new("RGB",(1120,614),BG)
    d=ImageDraw.Draw(im)
    def t(x,y,s,n=22,c=FG,b=False,anchor=None):
        d.text((x,y),s,fill=c,font=ImageFont.truetype(
            "DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf",n),anchor=anchor)
    t(34,22,"ROBÓTICA DO ZERO  /  05  /  JACOBIANO",18,BLUE,True)
    t(34,53,titulo,40,FG,True)
    t(34,108,sub,22,MUTED)
    for box in [(34,155,535,522),(553,155,1086,522)]:
        d.rounded_rectangle(box,17,fill=PANEL)
    return im,d,t


def dot(d,p,r,c):
    x,y=p
    d.ellipse((x-r,y-r,x+r,y+r),fill=c)


def seta(d,p,q,c,w=3):
    d.line((p,q),fill=c,width=w)
    if math.dist(p,q)<10:
        return
    a=math.atan2(q[1]-p[1],q[0]-p[0])
    d.polygon([q]+[(q[0]-12*math.cos(a+b),q[1]-12*math.sin(a+b))
                   for b in (-.46,.46)],fill=c)


def num(v,n):
    if abs(v)<.5*10**(-n):v=0.
    return f"{v:.{n}f}".replace(".",",").replace("-","−")


def robo(d,t,q):
    def P(x,y): return (108+x*630,457-y*630)
    for k in range(0,11):
        x=P(k*.06,0)[0]
        d.line((x,226,x,473),fill=GRID)
    for k in range(1,7):
        y=P(0,k*.06)[1]
        d.line((74,y,505,y),fill=GRID)
    seta(d,(74,457),(506,457),MUTED,2)
    seta(d,(108,479),(108,212),MUTED,2)
    t(488,469,"+x",18,MUTED,True);t(73,206,"+y",18,MUTED,True)
    O=P(0,0);E=P(L1*np.cos(q[0]),L1*np.sin(q[0]));F=P(*direta(q))
    d.line((O,E),fill=BLUE,width=12);d.line((E,F),fill=PURPLE,width=11)
    dot(d,O,9,BLUE);dot(d,E,9,PURPLE);dot(d,F,8,AMBER)
    t(O[0]+10,O[1]+14,"q₁",16,BLUE,True);t(E[0]+13,E[1]+12,"q₂",16,PURPLE,True)
    return P,F


def colunas():
    im,d,t=tela("Cada junta preenche uma coluna","Mesmo braço 2R • q₁ = 30° • q₂ = 60°")
    t(53,171,"Gire uma junta por vez",24,FG,True)
    t(571,171,"J = variação da ponta por radiano",24,FG,True)
    q=np.deg2rad([30.,60.]);J=jacobiano(q);P,F=robo(d,t,q)
    for j,(c,leg) in enumerate([(BLUE,"q₁ + 1°"),(PURPLE,"q₂ + 1°")]):
        delta=J[:,j]*np.deg2rad(1.)
        punta=direta(q)
        # Ampliação somente do vetor para ficar legível na escala do braço.
        end=P(*(punta+delta*8))
        seta(d,F,end,c,4)
        t(end[0]-8,end[1]+(-11 if j==0 else 9),leg,17,c,True,"ra")
    t(53,494,"Setas ampliadas ×8 para enxergar o movimento.",17,MUTED)
    for j,c in enumerate((BLUE,PURPLE)):
        x=706+213*j
        t(x,231,f"q{['₁','₂'][j]} gira",24,c,True,"mm")
        for i in range(2):
            y=291+i*72
            d.rounded_rectangle((x-76,y-28,x+76,y+28),10,fill=BG,outline=c,width=2)
            t(x,y,num(J[i,j],4),25,c,True,"mm")
        r=J[:,j]*np.deg2rad(1)*100
        t(x,429,"Para +1°:",18,MUTED,True,"mm")
        t(x,462,f"({num(r[0],2)}; {num(r[1],2)}) cm",19,c,True,"mm")
    t(581,291,"x",20,MUTED,True,"mm");t(581,363,"y",20,MUTED,True,"mm")
    t(34,556,"Coluna 1: giro no ombro. Coluna 2: giro no cotovelo com o ombro parado.",22,FG,True)
    t(34,587,"Valores para +1° são aproximações locais, não movimentos exatos para giros grandes.",17,MUTED)
    return im


def elipse(deg):
    im,d,t=tela("Quando o braço perde uma direção",f"Ombro em 0° • cotovelo em {deg}° • velocidades da ponta no plano")
    t(53,172,"Braço no espaço de posições",24,FG,True)
    t(571,172,"Velocidades possíveis da ponta",24,FG,True)
    q=np.deg2rad([0.,deg]);J=jacobiano(q);P,F=robo(d,t,q)
    t(F[0]+10,F[1]-26,"Ponta",18,AMBER,True)
    ctr=(816,353); scale=240
    def R(v):return ctr[0]+scale*v[0],ctr[1]-scale*v[1]
    for j in range(-5,6):
        x,y=R((j/10,j/10))
        d.line((x,217,x,486),fill=GRID);d.line((662,y,973,y),fill=GRID)
    seta(d,(662,353),(980,353),MUTED,2);seta(d,(816,488),(816,217),MUTED,2)
    t(989,348,"vₓ",19,MUTED,True);t(830,213,"vᵧ",19,MUTED,True)
    xy=[R(J @ np.array([np.cos(a),np.sin(a)])) for a in np.linspace(0,2*np.pi,97)]
    if deg:
        d.polygon(xy,fill="#294d53")
    d.line(xy,fill=GREEN,width=5)
    for j,c in enumerate((BLUE,PURPLE)):
        seta(d,ctr,R(J[:,j]),c,3)
    if not deg:
        t(571,483,"Sem velocidade horizontal neste instante.",20,AMBER,True)
    else:
        t(571,483,"Contorno: comandos de junta com norma 1 rad/s.",17,MUTED)
    s=np.linalg.svd(J,compute_uv=False)[-1]
    t(34,558,f"Menor semieixo: {num(s,4)} m/s",24,AMBER,True)
    t(560,558,f"det J = {num(np.linalg.det(J),5)} m²/rad²",23,FG,True)
    t(34,589,"Escalas fixas: quando q₂ chega a zero, a elipse vira uma linha.",17,MUTED)
    return im


if __name__=="__main__":
    colunas().save(OUT/"colunas-do-jacobiano.png",optimize=True)
    elipse(0).save(OUT/"braco-estendido.png",optimize=True)
    ang=list(range(72,0,-3))+[0]+list(range(3,72,3))
    frames=[elipse(a).quantize(colors=64,dither=Image.Dither.NONE) for a in ang]
    frames[0].save(OUT/"elipse-singularidade.gif",save_all=True,append_images=frames[1:],
                   duration=[1450 if not a else 150 for a in ang],loop=0,optimize=True,disposal=1)
