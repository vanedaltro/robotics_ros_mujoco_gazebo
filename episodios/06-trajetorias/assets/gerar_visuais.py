"""Figuras de trajetórias por cinemática, com Pillow e DejaVu Sans."""
from math import cos, degrees, sin
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont
OUT=Path(__file__).resolve().parent
sys.path.insert(0,str(OUT.parent))
from trajetoria import L1,direto,escala,juntas,reta

BG,PANEL,GRID,FG,MUTED="#101d31","#182a44","#31496a","#f3f7ff","#aebfd5"
BLUE,PURPLE,GREEN,AMBER="#67daff","#d8b3ff","#92ecc4","#ffd078"


def tela(titulo,sub):
    im=Image.new("RGB",(1120,620),BG);d=ImageDraw.Draw(im)
    def t(x,y,s,n=22,c=FG,b=False,anchor=None):
        d.text((x,y),s,fill=c,font=ImageFont.truetype(
          "DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf",n),anchor=anchor)
    t(34,22,"ROBÓTICA DO ZERO  /  06  /  TRAJETÓRIAS",18,BLUE,True)
    t(34,53,titulo,39,FG,True);t(34,109,sub,22,MUTED)
    for box in [(34,155,537,529),(554,155,1086,529)]:
        d.rounded_rectangle(box,17,fill=PANEL)
    return im,d,t


def dot(d,p,r,c):
    x,y=p; d.ellipse((x-r,y-r,x+r,y+r),fill=c)


def num(v,n=1):
    return f"{0. if abs(v)<.5*10**(-n) else v:.{n}f}".replace(".",",")


def curvas():
    im,d,t=tela("Mesmos pontos, caminhos diferentes","Interpolar as juntas não obriga a garra a percorrer uma reta.")
    t(53,172,"O caminho da ponta",25,FG,True); t(573,172,"O que escolhemos interpolar?",25,FG,True)
    def P(x,y):return 140+585*x,502-585*y
    for k in range(0,6):
        x,y=P(k/10,k/10)
        d.line((x,217,x,502),fill=GRID);d.line((88,y,497,y),fill=GRID)
    d.line((P(-.08,0),P(.56,0)),fill=MUTED,width=2);d.line((P(0,0),P(0,.50)),fill=MUTED,width=2)
    t(494,502,"x",17,MUTED,True);t(116,211,"y",17,MUTED,True)
    ps=[P(*direto(juntas(2*i/100,2,"quintico")[0])) for i in range(101)]
    a,b=ps[0],ps[-1]
    d.line((a,b),fill=GREEN,width=4);d.line(ps,fill=BLUE,width=6)
    mid=ps[50];lin=((a[0]+b[0])/2,(a[1]+b[1])/2)
    d.line((mid,lin),fill=AMBER,width=3)
    for pt,r,c in [(a,7,FG),(b,7,FG),(mid,6,BLUE),(lin,6,GREEN)]:dot(d,pt,r,c)
    t(a[0]+11,a[1]+7,"A",20,FG,True);t(b[0]-24,b[1]-19,"B",20,FG,True)
    t(mid[0]+15,mid[1]-16,"meio em juntas",17,BLUE,True)
    t(lin[0]-15,lin[1]-12,"meio em XY",17,GREEN,True,"ra")
    t(573,232,"Em juntas",24,BLUE,True);t(573,272,"(0°, 90°) → (60°, 30°)",24,FG)
    t(573,312,"A soma dos ângulos fica em 90°.",21,MUTED)
    t(573,366,"Em XY",24,GREEN,True);t(573,406,"Ligamos A e B com uma reta.",23,FG)
    t(573,444,"A IK recalcula as juntas a cada ponto.",21,MUTED)
    t(573,488,"4,02 cm entre os pontos de meio.",22,AMBER,True)
    t(34,560,"Escolher a curva e escolher a velocidade ao longo dela são decisões diferentes.",21,FG,True)
    return im


def quadro(tempo):
    im,d,t=tela("O mesmo caminho, dois ritmos",f"Duração igual: 2 s  •  t = {num(tempo,2)} s  •  movimento em juntas")
    for i,(nome,cor) in enumerate((("cubico",BLUE),("quintico",PURPLE))):
        off=34+520*i
        q,v,a=juntas(tempo,2,nome)
        t(off+20,171,"Polinômio cúbico" if i==0 else "Polinômio quíntico",26,cor,True)
        def P(x,y):return off+112+550*x,488-550*y
        for k in range(5):
            x,y=P(k*.10,k*.10)
            d.line((x,234,x,488),fill=GRID);d.line((off+48,y,off+449,y),fill=GRID)
        A=P(0,0);E=P(L1*cos(q[0]),L1*sin(q[0]));F=P(*direto(q))
        trace=[P(*direto(juntas(2*k/60,2,nome)[0])) for k in range(61)]
        d.line(trace,fill=GRID,width=4)
        d.line((A,E),fill=cor,width=11);d.line((E,F),fill=GREEN,width=10)
        for p,r,c in ((A,8,cor),(E,8,cor),(F,8,AMBER)):dot(d,p,r,c)
        s,_,_=escala(tempo,2,nome)
        t(off+230,220,f"Avanço: {num(100*s,0)}%",20,AMBER,True)
        t(off+19,500,f"q₁ = {num(degrees(q[0]))}°   •   q̇₁ = {num(degrees(v[0]))}°/s   •   q̈₁ = {num(degrees(a[0]))}°/s²",
          19,cor,True)
    t(34,560,"O cúbico zera a velocidade nas pontas. O quíntico zera também a aceleração.",21,FG,True)
    t(34,590,"Mesma duração: pico de velocidade do ombro = 45°/s (cúbico) e 56,25°/s (quíntico).",18,MUTED)
    return im


if __name__=="__main__":
    curvas().save(OUT/"juntas-ou-reta.png",optimize=True)
    quadro(.5).save(OUT/"dois-ritmos.png",optimize=True)
    times=[i/25 for i in range(51)]
    frames=[quadro(u).quantize(colors=64,dither=Image.Dither.NONE) for u in times]
    frames[0].save(OUT/"trajetorias-dois-ritmos.gif",save_all=True,append_images=frames[1:],
                   duration=[800]+[130]*49+[1000],loop=0,optimize=True,disposal=1)
