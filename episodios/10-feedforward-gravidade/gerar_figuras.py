"""Gera as PNGs e o GIF de 41 quadros; usa Pillow e DejaVu Sans."""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from feedforward import CASOS, simular

P = Path(__file__).with_name('figuras')
P.mkdir(exist_ok=True)
B, BOX, LINE, W, GRAY, T, O, RED = '#101a33','#182746','#3d5175','#f5f8fc','#c1d1e8','#56e6d2','#ffbc86','#ff939e'

def words(d,x,y,s,f=22,col=W,b=False,anchor=None):
    name='DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf'
    d.text((x,y),s,font=ImageFont.truetype(name,f),fill=col,anchor=anchor)

def base(title, subtitle, h=516):
    im=Image.new('RGB',(1080,h),B); d=ImageDraw.Draw(im)
    words(d,42,24,'ROBÓTICA DO ZERO  /  BLOCO 2  /  EPISÓDIO 10',18,T,True)
    words(d,42,57,title,39,W,True)
    words(d,42,113,subtitle,22,GRAY)
    return im,d

def box(d,rect,color=LINE):
    d.rounded_rectangle(rect,15,fill=BOX,outline=color,width=2)

def arrow(d,x,y,z,c):
    d.line((x,y,x,z),fill=c,width=4)
    d.polygon(((x,z),(x-7,z-11),(x+7,z-11)),fill=c)

im,d=base('O torque antes do erro','Feedforward de gravidade em um braço de 30 cm')
box(d,(42,166,1038,458))
a,cm,p=171,439,707
d.line((a,261,p,261),fill=T,width=14)
for x in (a,cm,p):d.ellipse((x-7,254,x+7,268),fill=W)
words(d,a,215,'Pivô',20,W,True,'mm'); words(d,cm,215,'Centro do elo',20,W,True,'mm'); words(d,p,215,'Carga',20,W,True,'mm')
arrow(d,cm,277,346,O);arrow(d,p,277,346,O)
words(d,cm,355,'Peso do elo',18,GRAY,False,'mt');words(d,p,355,'Peso da carga',18,GRAY,False,'mt')
words(d,819,235,'0,15 m até o centro',19,T);words(d,819,274,'0,30 m até a carga',19,T)
words(d,65,414,'Na horizontal: torque = peso × distância do pivô.',22,W,True)
im.save(P/'capa.png')

im,d=base('Quanto torque cabe no motor?','Braço na horizontal • Limite ideal de 0,60 N·m')
box(d,(42,166,1038,457))
x0,scale=260,820
limit=x0+.60*scale
d.line((limit,207,limit,382),fill=W,width=3)
words(d,limit,184,'Limite 0,60',19,W,True,'mt')
for i,(caption,v,col) in enumerate([('Sem carga',.44145,T),('Carga de 40 g',.55917,T),('Carga de 100 g',.73575,RED)]):
    y=246+59*i
    words(d,71,y,caption,20,W,True,'lm')
    d.rounded_rectangle((x0,y-9,x0+v*scale,y+9),5,fill=col)
    words(d,x0+v*scale+11,y,f'{v:.5f}'.replace('.',','),19,col,True,'lm')
words(d,69,414,'100 g: faltam 0,13575 N·m para manter a horizontal.',22,RED,True)
im.save(P/'limite-de-torque.png')

modes=[simular(CASOS[i]) for i in (0,1,4)]
colors=[O,T,RED]
def draw(t=None):
    im,d=base('Mesmo alvo, três respostas','De −30° até a horizontal • Mesmo PD e mesmo limite de torque',547)
    box(d,(42,164,698,501))
    x,y,w,h=107,216,558,237
    def xy(s,q): return x+s*w/2., y+(7-q)*h/47
    for q in [-40,-30,-20,-10,0]:
        _,k=xy(0,q); d.line((x,k,x+w,k),fill=LINE,width=2 if q==0 else 1);words(d,x-10,k,str(q)+'°',16,GRAY,False,'rm')
    for s in [0,.5,1.,1.5,2.]:
        a,_=xy(s,0);words(d,a,y+h+11,f'{s:g} s',16,GRAY,False,'mt')
    words(d,x,y-31,'Ângulo da junta (°)',21,W,True)
    for rows,c in zip(modes,colors):
        d.line([xy(r[0],math.degrees(r[1])) for r in rows[:201]],fill=c,width=4)
    if t is not None:
        k,_=xy(t,0);d.line((k,y,k,y+h),fill=W,width=1)
    for i,(label,rows,c) in enumerate(zip(['PD · sem carga','PD + FF · sem carga','PD + FF · 100 g'],modes,colors)):
        top=164+115*i
        box(d,(726,top,1038,top+106),c)
        words(d,743,top+9,label,21,c,True)
        if t is None:
            q=math.degrees(rows[-1][1]); words(d,745,top+56,f'{q:+.2f}° ao final de 8 s'.replace('.',','),20)
        else:
            r=rows[round(t/.01)];q=r[1]
            ax,ay=802,top+65
            d.line((ax-18,ay,ax+75,ay),fill=LINE,width=2)
            d.line((ax,ay,ax+52*math.cos(q),ay-52*math.sin(q)),fill=c,width=7)
            d.ellipse((ax-5,ay-5,ax+5,ay+5),fill=W)
            words(d,897,top+46,f'{math.degrees(q):+.1f}°'.replace('.',','),23,c,True)
            words(d,897,top+79,f'{r[-1]:.2f} N·m'.replace('.',','),17,GRAY)
    words(d,42,516,'Alvo: 0°  |  FF = feedforward de gravidade  |  Torque máximo: 0,60 N·m',18,GRAY)
    return im

draw().save(P/'respostas.png')
palette=draw(0).resize((830,420)).quantize(colors=96)
frames=[draw(i*.05).resize((830,420)).quantize(palette=palette,dither=Image.Dither.NONE) for i in range(41)]
frames[0].save(P/'braco-feedforward.gif',save_all=True,append_images=frames[1:],duration=[80]*40+[700],loop=0,optimize=True)
assert Image.open(P/'braco-feedforward.gif').n_frames == 41
