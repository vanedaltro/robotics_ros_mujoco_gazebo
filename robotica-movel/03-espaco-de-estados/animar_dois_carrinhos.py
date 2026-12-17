"""Renderiza a abertura do EP03 com Pillow. Uso: python animar_dois_carrinhos.py saida.gif."""
import argparse
from math import cos, exp, expm1, sin
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W, H = 960, 540
BG, INK, SUB, WHITE, BRD = '#f3f7fc', '#132541', '#38516b', '#ffffff', '#d2deed'
BLUE, TEAL = '#215eb1', '#087766'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans'

def font(size, bold=False):
    name = 'DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'
    try:
        return ImageFont.truetype(name, size)
    except OSError:
        try:
            return ImageFont.truetype(FONT + ('-Bold.ttf' if bold else '.ttf'), size)
        except OSError:
            return ImageFont.load_default(size=size)

def fmt(n):
    return f'{n:.2f}'.replace('.', ',')

def state(t, v0):
    """Solução de x' = v e v' = -0.5v, com x(0)=0 e torque zero."""
    return -2*v0*expm1(-.5*t), v0*exp(-.5*t)

def render(t):
    im = Image.new('RGB',(W,H),BG)
    d = ImageDraw.Draw(im)
    def text(x,y,s,size,color=INK,bold=False,anchor='la'):
        d.text((x,y),s,fill=color,font=font(size,bold),anchor=anchor)
    d.rounded_rectangle((32,24,255,54),radius=12,fill='#e2ecf9')
    text(47,29,'ROBÓTICA MÓVEL · 03',17,BLUE,True)
    text(32,67,'Mesmo x inicial, futuros diferentes',38,INK,True)
    text(32,120,'Duas pistas paralelas. Mesmo torque: zero.',22,SUB)
    d.rounded_rectangle((753,109,928,151),radius=13,fill=INK)
    text(841,130,'t = '+fmt(t)+' s',21,WHITE,True,'mm')
    for top,label,v0,c in [(171,'Carrinho A · parado',0.,BLUE),
                            (318,'Carrinho B · já em movimento',1.,TEAL)]:
        d.rounded_rectangle((32,top,928,top+130),radius=16,fill=WHITE,outline=BRD,width=2)
        x,v=state(t,v0)
        yy=top+89
        track0, track1 = 282, 850
        xx=track0+round(520*x)
        text(54,top+14,label,21,c,True)
        text(900,top+23,'x = '+fmt(x)+' m     v = '+fmt(v)+' m/s',19,INK,False,'rm')
        d.line((222,yy,track1,yy),fill=BRD,width=4)
        d.polygon([(track1,yy-5),(track1+12,yy),(track1,yy+5)],fill=SUB)
        for k in range(5):
            u=track0+round(520*k*.2)
            d.line((u,yy-10,u,yy+9),fill=BRD,width=2)
            text(u,yy+18,fmt(k*.2),13,SUB,False,'mt')
        d.line((track0,yy-33,track0,yy+5),fill='#a3b3c6',width=2)
        # A posição x é a do centro do chassi; o ícone fica acima da régua.
        yc=yy-18
        d.rounded_rectangle((xx-43,yc-16,xx+43,yc+5),radius=8,fill=c)
        d.rounded_rectangle((xx-27,yc-27,xx+13,yc-13),radius=7,fill=c)
        d.polygon([(xx+41,yc-12),(xx+52,yc-5),(xx+41,yc+1)],fill=c)
        for off in (-24,24):
            wx,wy=xx+off,yc+7
            d.ellipse((wx-10,wy-10,wx+10,wy+10),fill=INK)
            a=x/.05
            for i in range(2):
                theta=a+i*1.57079632679
                dx,dy=6*cos(theta),6*sin(theta)
                d.line((wx-dx,wy-dy,wx+dx,wy+dy),fill=WHITE,width=1)
        if v>0:
            end=xx+80+round(33*v)
            d.line((xx+60,yc-8,end,yc-8),fill=c,width=3)
            d.polygon([(end+8,yc-8),(end-3,yc-14),(end-3,yc-2)],fill=c)
    text(32,479,'Estado = [posição, velocidade]     •     Ilustração do modelo, sem simulação física',18,SUB)
    return im

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('saida',type=Path)
    args=parser.parse_args()
    frames=[render(i/24) for i in range(25)]
    durations=[1000]+[105]*23+[1200]
    frames[0].save(args.saida,save_all=True,append_images=frames[1:],duration=durations,loop=0,optimize=True)

if __name__=='__main__':
    main()
