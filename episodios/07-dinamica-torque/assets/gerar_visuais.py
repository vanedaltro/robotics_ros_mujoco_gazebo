"""Figuras e GIF analíticos, com Pillow e DejaVu Sans."""
import math
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont
OUT=Path(__file__).resolve().parent
sys.path.insert(0,str(OUT.parent))
from dinamica import L1,L2,G,referencia,torque

BG,PANEL,GRID,FG,MUTED="#101d31","#182a44","#31496a","#f3f7ff","#aebfd5"
BLUE,PURPLE,GREEN,AMBER="#67daff","#d8b3ff","#92ecc4","#ffd078"


def tela(titulo,sub):
    im=Image.new("RGB",(1120,620),BG);d=ImageDraw.Draw(im)
    def t(x,y,s,n=22,c=FG,b=False,anchor=None):
        d.text((x,y),s,fill=c,font=ImageFont.truetype(
          "DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf",n),anchor=anchor)
    t(34,22,"ROBÓTICA DO ZERO  /  07  /  DINÂMICA",18,BLUE,True)
    t(34,53,titulo,39,FG,True);t(34,109,sub,22,MUTED)
    for box in [(34,155,536,532),(553,155,1086,532)]:
        d.rounded_rectangle(box,17,fill=PANEL)
    return im,d,t


def dot(d,p,r,c):
    x,y=p; d.ellipse((x-r,y-r,x+r,y+r),fill=c)


def seta(d,p,q,c,w=3):
    d.line((p,q),fill=c,width=w)
    a=math.atan2(q[1]-p[1],q[0]-p[0])
    d.polygon([q]+[(q[0]-11*math.cos(a+b),q[1]-11*math.sin(a+b))
                   for b in (-.46,.46)],fill=c)


def num(v,n=3):
    if abs(v)<.5*10**(-n):v=0
    return f"{v:.{n}f}".replace(".",",").replace("-","−")


def parado():
    im,d,t=tela("Quanto torque para segurar o braço?","Plano XY vertical  •  gravidade para −y  •  torque positivo anti-horário")
    t(53,173,"Peso × distância horizontal",25,FG,True)
    t(573,173,"Some só os pesos após a junta",25,FG,True)
    x0=91;x1=332;x2=492;y=321
    d.line(((x0,y),(x1,y)),fill=BLUE,width=13)
    d.line(((x1,y),(x2,y)),fill=PURPLE,width=13)
    dot(d,(x0,y),10,BLUE);dot(d,(x1,y),10,PURPLE);dot(d,(x2,y),10,AMBER)
    t(x0-24,368,"Ombro",17,BLUE,True)
    t(x1-31,368,"Cotovelo",17,PURPLE,True)
    for x,tag,col,val in [((x0+x1)//2,"Elo 1",BLUE,"0,30 kg"),((x1+x2)//2,"Elo 2",PURPLE,"0,20 kg"),(x2,"Carga",AMBER,"0,10 kg")]:
        t(x,235,tag,18,col,True,"mm")
        t(x,260,val,17,MUTED,False,"mm")
        dot(d,(x,y),6,col)
        seta(d,(x,y+12),(x,y+65),col,4)
    for scale_y,start,ends,tag,c in [
        (426,x0,((212,"15 cm"),(412,"40 cm"),(492,"50 cm")),"Ombro",BLUE),
        (478,x1,((412,"10 cm"),(492,"20 cm")),"Cotovelo",PURPLE)]:
        t(55,scale_y-24,tag,16,c,True)
        d.line(((start,scale_y),(492,scale_y)),fill=GRID,width=2)
        for end,label in ends:
            d.line(((end,scale_y-7),(end,scale_y+7)),fill=c,width=2)
            t(end,scale_y+22,label,17,c,True,"mm")
    t(573,222,"Ombro: elos 1 e 2 + carga",23,BLUE,True)
    t(573,261,"9,81 × (0,30·0,15 + 0,20·0,40 + 0,10·0,50)",20,FG)
    t(573,294,"= 1,717 N·m",26,BLUE,True)
    t(573,355,"Cotovelo: elo 2 + carga",23,PURPLE,True)
    t(573,395,"9,81 × (0,20·0,10 + 0,10·0,20)",20,FG)
    t(573,428,"= 0,392 N·m",26,PURPLE,True)
    t(573,493,"Resultados arredondados a três casas.",17,MUTED)
    t(34,562,"A gravidade faz o braço girar para baixo. Os motores compensam esse momento.",21,FG,True)
    return im


def amostra(t):
    q,dq,ddq=referencia(t)
    return q,torque(q,dq,ddq,0.),torque(q,dq,ddq,.10)


SERIES=[amostra(i/40) for i in range(81)]


def movimento(tempo):
    q,sem,com=amostra(tempo)
    im,d,t=tela("O mesmo movimento, com e sem carga",f"Trajetória quíntica do episódio 6  •  t = {num(tempo,2)} s de 2,00 s")
    t(53,173,"Braço em movimento",25,FG,True);t(573,173,"Torque de atuação (N·m)",25,FG,True)
    def P(x,y):return 122+510*x,467-510*y
    for k in range(6):
        x,y=P(k/10,k/10)
        d.line((x,222,x,467),fill=GRID); d.line((85,y,490,y),fill=GRID)
    a,b=q
    x1,y1=L1*math.cos(a),L1*math.sin(a)
    x2,y2=x1+L2*math.cos(a+b),y1+L2*math.sin(a+b)
    p0,p1,p2=P(0,0),P(x1,y1),P(x2,y2)
    d.line((p0,p1),fill=BLUE,width=12);d.line((p1,p2),fill=PURPLE,width=12)
    dot(d,p0,9,BLUE);dot(d,p1,9,PURPLE);dot(d,p2,10,AMBER)
    seta(d,(p2[0],p2[1]+16),(p2[0],p2[1]+61),AMBER,4)
    t(p2[0]+17,p2[1]-10,"Carga de 100 g",17,AMBER,True)
    t(53,494,f"q₁ = {num(math.degrees(a),1)}°  •  q₂ = {num(math.degrees(b),1)}°",20,FG)
    for j,(yl,yh,low,high) in enumerate(((244,324,.4,1.5),(402,482,-.022,.022))):
        def xy(tm,tau):return 674+375*tm/2, yh-(tau-low)/(high-low)*(yh-yl)
        for k in range(6):
            x=xy(2*k/5,0)[0]
            d.line((x,yl,x,yh),fill=GRID)
        for frac in (0.,.5,1.):
            yy=yl+(yh-yl)*frac
            d.line((674,yy,1049,yy),fill=GRID)
            t(666,yy,num(high-frac*(high-low),2),14,MUTED,False,"rm")
        for m,c,v in ((1,BLUE,sem[j]),(2,AMBER,com[j])):
            pts=[xy(i/40,row[m][j]) for i,row in enumerate(SERIES)]
            d.line(pts,fill=c,width=3)
            dot(d,xy(tempo,v),5,c)
        x=xy(tempo,0)[0]
        d.line((x,yl,x,yh),fill=MUTED,width=1)
        t(573,215+j*157,"Ombro" if j==0 else "Cotovelo",20,FG,True)
        t(768,220+j*157,f"sem {num(sem[j])}",17,BLUE,True)
        t(928,220+j*157,f"com {num(com[j])}",17,AMBER,True)
        t(669,yh+8,"0 s",15,MUTED); t(1018,yh+8,"2 s",15,MUTED)
    t(34,558,"Mesma trajetória. O torque do cotovelo oscila mesmo com o segundo elo vertical.",20,FG,True)
    t(34,591,"Azul: sem carga. Amarelo: 100 g. Os dois gráficos usam escalas verticais diferentes.",17,MUTED)
    return im


if __name__=="__main__":
    parado().save(OUT/"torque-na-mao.png",optimize=True)
    movimento(.5).save(OUT/"torque-em-movimento.png",optimize=True)
    frames=[movimento(i/24).quantize(colors=64,dither=Image.Dither.NONE) for i in range(49)]
    frames[0].save(OUT/"torque-com-e-sem-carga.gif",save_all=True,append_images=frames[1:],
                   duration=[800]+[135]*47+[1100],loop=0,optimize=True,disposal=1)
