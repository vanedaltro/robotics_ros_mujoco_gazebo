"""Diagramas e GIF reproduzíveis a partir da cinemática; requer Pillow."""
from pathlib import Path
import math
import sys
from PIL import Image, ImageDraw, ImageFont

OUT=Path(__file__).resolve().parent
sys.path.insert(0,str(OUT.parent))
from inversa import inversa, direta, L1, L2

BG,PANEL,GRID,FG,MUTED="#101d31","#182a44","#334967","#f3f7ff","#b5c7df"
BLUE,PURPLE,AMBER,GREEN,RED="#67daff","#d8b3ff","#ffd078","#92ecc4","#ff9eaa"
REF=(.2598076211353316,.35)


def tela(titulo,sub):
    im=Image.new("RGB",(1120,620),BG)
    d=ImageDraw.Draw(im)
    def t(x,y,s,n=22,c=FG,b=False,anchor=None):
        d.text((x,y),s,fill=c,font=ImageFont.truetype(
            "DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf",n),anchor=anchor)
    t(34,22,"ROBÓTICA DO ZERO  /  04  /  CINEMÁTICA INVERSA",18,BLUE,True)
    t(34,53,titulo,40,FG,True)
    t(34,107,sub,22,MUTED)
    return im,d,t


def dot(d,p,r,c):
    x,y=p
    d.ellipse((x-r,y-r,x+r,y+r),fill=c)


def seta(d,p,q,c,w=3):
    d.line((p,q),fill=c,width=w)
    a=math.atan2(q[1]-p[1],q[0]-p[0])
    d.polygon([q]+[(q[0]-11*math.cos(a+b),q[1]-11*math.sin(a+b))
                   for b in (-.45,.45)],fill=c)


def num(v,n=2):
    return f"{v:.{n}f}".replace(".",",").replace("-","−")


def bracos(x,y):
    im,d,t=tela("Mesmo alvo, duas poses",f"Alvo: x = {num(x*100)} cm   |   y = {num(y*100)} cm")
    for i,((q1,q2),c) in enumerate(zip(inversa(x,y),(BLUE,PURPLE),strict=True)):
        xx=34+538*i
        d.rounded_rectangle((xx,153,xx+514,541),16,fill=PANEL)
        t(xx+18,171,("A  •  q₂ positivo" if i==0 else "B  •  q₂ negativo"),26,c,True)
        def P(x,y): return xx+115+x*470,447-y*470
        for j in range(-1,9):
            p=P(j*.06,0)[0]
            d.line((p,220,p,471),fill=GRID)
        for j in range(10):
            p=P(0,j*.05)[1]
            d.line((xx+34,p,xx+456,p),fill=GRID)
        seta(d,P(-.13,0),P(.73,0),MUTED,2)
        seta(d,P(0,-.05),P(0,.49),MUTED,2)
        t(xx+464,453,"+X",17,MUTED,True)
        t(xx+91,204,"+Y",17,MUTED,True)
        O=P(0,0)
        E=P(L1*math.cos(q1),L1*math.sin(q1))
        F=P(*direta(q1,q2))
        d.line((O,E),fill=c,width=12)
        d.line((E,F),fill=GREEN,width=10)
        seta(d,F,P(x+.064*math.cos(q1+q2),y+.064*math.sin(q1+q2)),AMBER,4)
        dot(d,O,8,c);dot(d,E,8,c);dot(d,F,7,AMBER)
        t(O[0]+9,O[1]+10,"Base",16,c,True)
        t(E[0]+10,E[1]+11,"Cotovelo",15,c,True)
        t(F[0]+12,F[1]-30,"Alvo",16,AMBER,True)
        t(xx+18,500,
          f"q₁ = {num(math.degrees(q1),1)}°   q₂ = {num(math.degrees(q2),1)}°   Garra = {num(math.degrees(q1+q2),1)}°",
          20,c,True)
    t(35,565,"Seta amarela: direção da garra. Cada lado mantém seu ramo; não há salto entre poses.",20,MUTED)
    return im


def triangulo():
    im,d,t=tela("O triângulo e o alcance","Do desenho à lei dos cossenos   •   Braço com elos de 30 cm e 20 cm")
    for box in [(34,153,548,534),(572,153,1086,534)]:
        d.rounded_rectangle(box,16,fill=PANEL)
    t(53,173,"O ângulo interno no cotovelo",24,FG,True)
    t(590,173,"Onde o alvo pode estar?",24,FG,True)
    O=(107,472); E=(107+570*L1*math.cos(math.pi/6),472-570*L1*.5)
    F=(107+570*REF[0],472-570*REF[1])
    d.polygon((O,E,F),fill="#223955")
    d.line((O,F),fill=AMBER,width=4)
    d.line((O,E),fill=BLUE,width=9); d.line((E,F),fill=GREEN,width=9)
    d.arc((E[0]-44,E[1]-44,E[0]+44,E[1]+44),150,270,fill=PURPLE,width=4)
    for p,c in [(O,BLUE),(E,PURPLE),(F,AMBER)]: dot(d,p,7,c)
    t(67,484,"Base",18,BLUE,True)
    t(E[0]+15,E[1]+4,"Cotovelo",17,PURPLE,True)
    t(F[0]+13,F[1]-26,"Alvo",17,AMBER,True)
    t(112,352,"r ≈ 43,59 cm",20,AMBER,True, "mm")
    t(173,455,"L₁",20,BLUE,True)
    t(E[0]+16,F[1]+44,"L₂",20,GREEN,True)
    t(283,345,"β = 120°",18,PURPLE,True)
    d.line(((225,358),(275,355)),fill=PURPLE,width=2)
    t(53,504,"β = 180° − |q₂|, portanto cos β = −cos q₂.",19,MUTED)
    xo,yo,sc=824,359,287
    for r,fill in [(.50,"#294e52"),(.10,PANEL)]:
        rr=r*sc
        d.ellipse((xo-rr,yo-rr,xo+rr,yo+rr),fill=fill,outline=GREEN,width=2)
    d.line((xo-160,yo,xo+160,yo),fill=GRID,width=2)
    d.line((xo,yo-147,xo,yo+146),fill=GRID,width=2)
    for ix,iy,c,label,off in [(0,0,RED,"perto demais",(-133,9)),(.2598,.35,AMBER,"alvo",(-43,-23)),(.54,.23,RED,"longe demais",(-9,-28))]:
        p=(xo+ix*sc,yo-iy*sc)
        dot(d,p,6,c);t(p[0]+off[0],p[1]+off[1],label,17,c,True,"ra" if label=="longe demais" else None)
    t(590,501,"10 cm ≤ r ≤ 50 cm, sem limites de junta.",19,GREEN,True)
    t(34,567,"Na borda interna ou externa, os dois ramos coincidem: só há uma pose geométrica.",20,MUTED)
    return im


if __name__=="__main__":
    bracos(*REF).save(OUT/"mesmo-alvo.png",optimize=True)
    triangulo().save(OUT/"triangulo-e-alcance.png",optimize=True)
    frames=[]
    for i in range(48):
        u=2*math.pi*i/48
        x=REF[0]+.035*math.sin(u)
        y=REF[1]+.022*(1-math.cos(u))
        frames.append(bracos(x,y).quantize(colors=64,dither=Image.Dither.NONE))
    frames[0].save(OUT/"dois-ramos.gif",save_all=True,append_images=frames[1:],
                   duration=160,loop=0,optimize=True,disposal=1)
