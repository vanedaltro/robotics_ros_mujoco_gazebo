"""Gera a figura e o GIF do EP01; requer Pillow e DejaVu Sans."""
from math import cos, sin, pi, atan2
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

W,H=1120,690
BG="#EFF4F8"; INK="#152842"; MUT="#425B73"; TEAL="#007C78"; PURPLE="#723BA4"; AMBER="#AA4D0B"
FONT=Path("/usr/share/fonts/truetype/dejavu")
def frame(d_cm):
    im=Image.new("RGB",(W,H),BG)
    d=ImageDraw.Draw(im)
    def t(x,y,msg,sz=22,col=INK,bold=False):
        font=ImageFont.truetype(str(FONT/("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf")),sz)
        d.text((x,y),msg,font=font,fill=col)
    def a(x,y,u,v,color,w=6):
        th=atan2(v-y,u-x)
        d.line((x,y,u,v),fill=color,width=w)
        d.polygon([(u,v),(u-17*cos(th-.48),v-17*sin(th-.48)),(u-17*cos(th+.48),v-17*sin(th+.48))],fill=color)
    def dot(x,y,c,r=6):d.ellipse((x-r,y-r,x+r,y+r),fill=c)
    t(38,23,"ROBÓTICA MÓVEL DO ZERO  /  01",16,TEAL,True)
    t(38,52,"Força × torque",42,INK,True)
    t(39,111,"Mesma força de 2 N, efeitos diferentes conforme a linha de ação.",23,MUT)
    for x in (37,574):
        d.rounded_rectangle((x,159,x+509,590),radius=24,fill="white",outline="#D8E3EE",width=2)
    t(60,182,"01   Força e translação",24,TEAL,True)
    t(597,182,"02   Torque em torno do pivô",23,PURPLE,True)
    d.rounded_rectangle((141,278,307,374),radius=18,fill="#D5EFEF",outline=TEAL,width=3)
    dot(222,326,INK)
    a(222,326,427,326,TEAL)
    t(326,287,"F = 2 N",22,TEAL,True)
    t(160,383,"centro de massa",18,MUT)
    d.line((78,326,141,326),fill="#A0BACA",width=2)
    t(64,465,"F resultante = m·a",30,TEAL,True)
    t(65,514,"Para m = 2 kg: a = 1 m/s².",22,INK)
    t(65,550,"A força passa pelo centro: torque zero.",18,MUT)
    xo,yo=704,433
    y=yo-14*d_cm
    d.line((xo,yo,xo,265),fill="#8D62B3",width=13)
    for xx in range(663,1014,14):
        d.line((xx,y,min(xx+7,1014),y),fill="#9DB2C6",width=2)
    dot(xo,yo,INK,11)
    t(618,419,"pivô",18,MUT)
    if d_cm>0.5:
        d.line((754,y,754,yo),fill=AMBER,width=3)
        for yy in (yo,y):d.line((745,yy,763,yy),fill=AMBER,width=3)
        t(766,(y+yo)/2-15,"d",21,AMBER,True)
    a(xo,y,935,y,PURPLE);dot(xo,y,PURPLE)
    t(945,y-31,"2 N",22,PURPLE,True)
    if d_cm>0.5:
        cx,cy,r=996,415,30
        def p(th):return cx+r*cos(th),cy+r*sin(th)
        pts=[p((a0/180)*pi) for a0 in range(-114,48,5)]
        d.line(pts,fill=PURPLE,width=4)
        a(*pts[-3],*pts[-1],PURPLE,4)
    t(596,467,"|τ| = r·F·sen θ = F·d",26,PURPLE,True)
    dist=f"{d_cm/100:.3f}".replace(".",",")
    torque=f"{2*d_cm/100:.3f}".replace(".",",")
    t(597,511,f"d = {dist} m    |τ| = {torque} N·m",22,INK,True)
    t(597,553,"d é a distância perpendicular à linha de ação.",17,MUT)
    d.rounded_rectangle((37,611,1083,656),radius=15,fill="#DDE9F4")
    t(58,621,"Quanto maior a distância perpendicular, maior o torque. Se d = 0, o torque é zero.",19,INK,True)
    return im

out=Path(sys.argv[1] if len(sys.argv)>1 else ".")
out.mkdir(parents=True,exist_ok=True)
frame(10).save(out/"forca-versus-torque.png", optimize=True)
samples=[frame(i).resize((840,518),Image.Resampling.LANCZOS) for i in range(11)]
pal=samples[0].quantize(colors=48)
frames=[f.quantize(palette=pal,dither=Image.Dither.NONE) for f in samples]
frames[0].save(out/"forca-versus-torque.gif",save_all=True,append_images=frames[1:],duration=[950]+[190]*9+[1500],loop=0,disposal=1,optimize=True)
