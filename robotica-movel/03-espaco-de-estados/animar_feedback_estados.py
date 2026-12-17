"""Lado a lado: uma amostra de feedback e o modelo da planta em espaço de estados."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

BG,INK,MUTED,EDGE='#f2f6fc','#102641','#364f6c','#c8d6e8'
BLUE,TEAL,ORANGE='#1a60ac','#087767','#a64409'
def font(n,b=False):
    key='DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf'
    try: return ImageFont.truetype(key,n)
    except OSError: return ImageFont.load_default(size=n)

def make(stage,fraction):
    im=Image.new('RGB',(1200,675),BG); d=ImageDraw.Draw(im)
    def t(x,y,s,n=20,c=INK,b=False,a='la'):
        d.text((x,y),s,font=font(n,b),fill=c,anchor=a)
    def box(xy,color,tag,sub,n,active):
        x,y,r,z=xy
        d.rounded_rectangle(xy,13,fill='#edf4fd' if active else 'white',outline=color if active else EDGE,width=3 if active else 2)
        t((r+x)//2,y+17,tag,n,color,True,'mt');t((r+x)//2,y+48,sub,17,MUTED,False,'mt')
    def arrow(points,c, pulse=False):
        d.line(points,fill=c,width=3,joint='curve')
        x,y=points[-1]; px,py=points[-2]
        if x>px: fin=[(x,y),(x-10,y-5),(x-10,y+5)]
        elif x<px: fin=[(x,y),(x+10,y-5),(x+10,y+5)]
        elif y>py: fin=[(x,y),(x-5,y-10),(x+5,y-10)]
        else: fin=[(x,y),(x-5,y+10),(x+5,y+10)]
        d.polygon(fin,fill=c)
        if pulse:
            lengths=[abs(b[0]-a[0])+abs(b[1]-a[1]) for a,b in zip(points,points[1:])]
            q=fraction*sum(lengths)
            for a,b,lg in zip(points,points[1:],lengths):
                if q<=lg or b==points[-1]:
                    u=min(1,q/lg);x=a[0]+(b[0]-a[0])*u;y=a[1]+(b[1]-a[1])*u;break
                q-=lg
            d.ellipse((x-10,y-10,x+10,y+10),fill='white',outline=c,width=3)
            d.ellipse((x-5,y-5,x+5,y+5),fill=c)
    t(25,20,'ROBÓTICA MÓVEL · 03',17,BLUE,True)
    t(25,51,'A mesma malha, vista de dois jeitos',39,INK,True)
    t(26,105,'Feedback por fora. As matrizes descrevem por dentro o carrinho e sua saída.',24,MUTED)
    for xy in [(23,150,561,525),(581,150,1176,525)]:
        d.rounded_rectangle(xy,16,fill='white',outline=EDGE,width=2)
    t(46,170,'1 · Diagrama clássico',28,BLUE,True)
    t(606,170,'2 · Modelo em espaço de estados',28,TEAL,True)
    t(46,207,'Quem manda, atua e mede?',19,MUTED)
    t(606,207,'Como o estado muda e qual saída volta?',19,MUTED)
    box((133,269,248,355),BLUE,'P','Kp = 0,10',25,stage==0)
    box((273,269,403,355),BLUE,'Atuador','motor',21,stage==1)
    box((428,269,538,355),BLUE,'Planta','carrinho',21,stage==2)
    box((285,411,445,494),TEAL,'Sensor','velocidade',22,stage in (3,4))
    d.ellipse((81,298,109,326),fill='white',outline=BLUE,width=2)
    t(95,312,'Σ',18,INK,True,'mm'); t(72,285,'+',17,BLUE,True); t(103,332,'−',17,TEAL,True)
    t(46,242,'r = 1,00 m/s',16,BLUE,True)
    arrow([(48,312),(81,312)],BLUE,stage==0)
    arrow([(109,312),(133,312)],BLUE,stage==0)
    arrow([(248,312),(273,312)],BLUE,stage==1)
    arrow([(403,312),(428,312)],BLUE,stage==2)
    arrow([(483,356),(483,452),(445,452)],TEAL,stage==3)
    arrow([(285,452),(95,452),(95,327)],TEAL,stage==4)
    t(113,413,'y = v medida',18,TEAL,True)
    t(606,245,'s = [x, v]ᵀ       ṡ = As + Bu       y = Cs + Du',22,INK,True)
    mats=[((603,293,855,373),BLUE,'A · dinâmica','A = [0  1 ; 0  −0,5]',2),
          ((898,293,1153,373),ORANGE,'B · torque → taxas','B = [0  10]ᵀ',1),
          ((603,406,855,486),TEAL,'C · estado → medida','C = [0  1]  ⇒  y = v',3),
          ((898,406,1153,486),TEAL,'D · atalho u → y','D = 0: sem atalho',4)]
    for xy,c,tag,sub,on in mats: box(xy,c,tag,sub,20,stage==on)
    arrow([(726,375),(726,406)],TEAL,stage==3)
    arrow([(899,332),(855,332)],ORANGE,stage==1)
    colors=(BLUE,ORANGE,BLUE,TEAL,TEAL)
    details=[
        ('Compare meta e sensor','O comparador calcula e = 1,00 − 0,40 = 0,60 m/s. O P pede u = 0,060 N·m.'),
        ('O motor atua','O torque entra pela matriz B: 10 × 0,060 = +0,60 m/s².'),
        ('A planta responde','A acrescenta −0,20 m/s² de arrasto. Líquido: +0,40 m/s²; em 0,25 s, v vai a 0,50 m/s.'),
        ('A saída é medida','C = [0, 1] escolhe v. Com sensor ideal, a nova leitura é 0,50 m/s.'),
        ('A medida volta, não o torque','D = 0: não há caminho instantâneo do motor à leitura. O próximo erro é 0,50 m/s.')]
    label,expl=details[stage]
    d.rounded_rectangle((23,542,1176,621),13,fill='white',outline=EDGE,width=2)
    t(46,552,label,23,colors[stage],True)
    t(46,583,expl,19,MUTED)
    t(25,643,'As matrizes descrevem planta e saída. O P, o motor e o sensor continuam tendo papéis separados.',19,INK)
    return im

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('arquivo',type=Path); out=p.parse_args().arquivo
    frames=[make(stage,f/5) for stage in range(5) for f in range(6)]
    durations=[110 if i%6<5 else 850 for i in range(len(frames))]
    frames[0].save(out,save_all=True,append_images=frames[1:],duration=durations,loop=0,optimize=True)
if __name__=='__main__': main()
