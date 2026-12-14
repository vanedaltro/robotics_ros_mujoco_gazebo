"""python assets/gerar_visuais.py — requer NumPy, Pillow e DejaVu Sans."""
import math
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent
sys.path.insert(0, str(OUT.parent))
from cinematica import fk

BG, FG, MUTED = "#101d31", "#f3f7ff", "#a9bcd5"
BLUE, PURPLE, AMBER = "#63d8ff", "#d0a9ff", "#ffcc70"
PANEL, GRID = "#182a44", "#304764"


def font(n, bold=False):
    return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf", n)


def frame(q1, q2):
    im = Image.new("RGB", (1024, 615), BG)
    d = ImageDraw.Draw(im)
    def t(x,y,s,n=24,c=FG,b=False,anchor=None):
        d.text((x,y),s,font=font(n,b),fill=c,anchor=anchor)
    def line(xy, color, w=2):
        d.line(xy, fill=color, width=w)
    def dot(pt,r,color):
        x,y=pt
        d.ellipse((x-r,y-r,x+r,y+r),fill=color)
    def pill(coords,s,c):
        d.rounded_rectangle(coords,radius=12,fill=PANEL,outline=c,width=2)
        t((coords[0]+coords[2])/2,(coords[1]+coords[3])/2,s,17,c,True,"mm")

    a,b=math.radians(q1),math.radians(q2)
    T=fk(a,b)
    x,y,z=T[:3,3]*100
    base=(91,451)
    def px(x,y): return (base[0]+6.2*x,base[1]-6.2*y)
    E=px(30*math.cos(a),30*math.sin(a))
    P=px(x,y)
    t(34,22,"ROBÓTICA DO ZERO  /  03",18,BLUE,True)
    t(34,53,"Das juntas à pose da ferramenta",40,FG,True)
    t(34,108,"Braço 2R • plano XY • +Z sai da tela",22,MUTED)
    d.rounded_rectangle((34,150,533,537),19,fill=PANEL)
    for i in range(0,61,10): line([(px(i,0)[0],182),(px(i,0)[0],499)],GRID)
    for i in range(0,41,10): line([(66,px(0,i)[1]),(497,px(0,i)[1])],GRID)
    line([(65,451),(499,451)],MUTED,2)
    line([(91,487),(91,177)],MUTED,2)
    t(491,460,"+X",19,MUTED,True); t(61,159,"+Y",19,MUTED,True)
    line([P,(P[0],451)],AMBER,2); line([P,(91,P[1])],AMBER,2)
    line([base,E],BLUE,12); line([E,P],PURPLE,12)
    for pt,r,c in [(base,11,BLUE),(E,10,PURPLE),(P,9,AMBER)]: dot(pt,r,c)
    d.arc((base[0]-48,base[1]-48,base[0]+48,base[1]+48),-q1,0,fill=BLUE,width=4)
    d.arc((E[0]-37,E[1]-37,E[0]+37,E[1]+37),-(q1+q2),-q1,fill=PURPLE,width=4)
    line([E,(E[0]+50*math.cos(a),E[1]-50*math.sin(a))],MUTED,2)
    t(base[0]+8,466,"O₀ • base",17,BLUE,True)
    t(base[0]+50,base[1]-22,"θ₁",17,BLUE,True)
    t(E[0]+31,E[1]-43,"θ₂",17,PURPLE,True)
    t(E[0]+5,E[1]+19,"O₁",19,PURPLE,True)
    t(P[0]+12,P[1]-27,"O₂",19,AMBER,True)
    pill((42,549,267,587),f"A₁: L₁=30 cm, θ₁={q1:02.0f}°",BLUE)
    pill((279,549,525,587),f"A₂: L₂=20 cm, θ₂={q2:02.0f}°",PURPLE)
    t(570,154,"T₀₂  =  A₁ × A₂",32,FG,True)
    t(709,207,"direções",18,BLUE,True,"mm"); t(924,207,"p (m)",18,AMBER,True,"mm")
    d.rounded_rectangle((857,229,994,441),14,fill="#483b36")
    for i,row in enumerate(T):
        for j,val in enumerate(row):
            val=0 if abs(val)<.0005 else val
            s=f"{val:.3f}".replace(".",",").replace("-","−")
            t(614+103*j,254+53*i,s,21,AMBER if j==3 and i<3 else (BLUE if i<3 and j<3 else MUTED),True,"mm")
    t(568,456,f"x: {x:05.2f}   y: {y:05.2f}   z: {z:.0f} cm".replace(".",","),25,AMBER,True)
    t(568,498,f"Orientação no plano: {q1+q2:.0f}°",23,FG)
    t(568,554,"Última coluna = origem de O₂ em O₀.",19,MUTED)
    return im


def infografico():
    im=Image.new("RGB",(1024,505),BG)
    d=ImageDraw.Draw(im)
    def t(x,y,s,n=24,c=FG,b=False):
        d.text((x,y),s,font=font(n,b),fill=c)
    t(36,22,"ROBÓTICA DO ZERO  /  DO DESENHO À FÓRMULA",18,BLUE,True)
    t(36,54,"O segundo elo tem dois ângulos?",40,FG,True)
    for x,c,label,sub in [(36,BLUE,"Elo 1: θ₁ = 30°","Ângulo medido a partir de +X"),
                          (523,PURPLE,"Elo 2: θ₂ = 60°","Ângulo medido a partir do elo 1")]:
        d.rounded_rectangle((x,134,x+464,281),radius=15,fill=PANEL,outline=c,width=2)
        t(x+19,151,label,31,c,True)
        t(x+19,204,sub,20,MUTED)
        t(x+19,240,"Em relação à base: "+("30°" if x==36 else "30° + 60° = 90°"),22,FG,True)
    t(36,311,"x = 30 cos(30°) + 20 cos(90°) = 25,98 cm",30,AMBER,True)
    t(36,363,"y = 30 sen(30°) + 20 sen(90°) = 35,00 cm",30,AMBER,True)
    t(36,438,"Em metros, esses valores entram na última coluna de T₀₂.",24,MUTED)
    return im


def entradas_dh():
    im=Image.new("RGB",(1024,480),BG)
    d=ImageDraw.Draw(im)
    def t(x,y,s,n=24,c=FG,b=False,anchor=None):
        d.text((x,y),s,font=font(n,b),fill=c,anchor=anchor)

    t(34,22,"ROBÓTICA DO ZERO  /  COMO PREENCHER A MATRIZ",18,BLUE,True)
    t(34,56,"Quais medidas entram em A₁ e A₂?",39,FG,True)
    for off,c,i,a,q in [(34,BLUE,1,"0,30",30),(524,PURPLE,2,"0,20",60)]:
        d.rounded_rectangle((off,129,off+466,410),18,PANEL,outline=c,width=2)
        t(off+18,148,f"Elo {i}  |  θ = {q}°  |  L = {a} m",23,c,True)
        t(off+119,203,"Ângulo θ",20,c,True,"mm")
        t(off+356,203,"Comprimento L + θ",16,AMBER,True,"mm")
        d.rounded_rectangle((off+295,227,off+451,383),12,fill="#483b36")
        for j,row in enumerate((("cos θ","−sen θ","0","L cos θ"),
                                ("sen θ","cos θ","0","L sen θ"),
                                ("0","0","1","0"),("0","0","0","1"))):
            for k,v in enumerate(row):
                col=AMBER if k==3 and j<2 else (c if k<2 and j<2 else MUTED)
                t(off+[55,153,245,373][k],247+39*j,v,23,col,True,"mm")
    t(34,435,"Use θ₂ relativo ao elo 1 em A₂. O giro total θ₁ + θ₂ aparece após A₁ × A₂.",20,MUTED)
    return im


if __name__ == "__main__":
    frame(30,60).save(OUT/"braco-e-matriz.png",optimize=True)
    infografico().save(OUT/"angulos-e-projecoes.png",optimize=True)
    entradas_dh().save(OUT/"entradas-da-matriz.png",optimize=True)
    frames=[]
    for i in range(60):
        u=2*math.pi*i/60
        a=30+18*math.sin(u)
        b=60-25*math.sin(u)+8*(1-math.cos(u))
        frames.append(frame(round(a),round(b)).quantize(colors=64,dither=Image.Dither.NONE))
    frames[0].save(OUT/"cinematica-direta.gif",save_all=True,append_images=frames[1:],duration=140,loop=0,optimize=True,disposal=1)
