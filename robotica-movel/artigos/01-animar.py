# Animação da referência analítica, não do simulador.
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import math

W,H=840,480
fonts=Path('/usr/share/fonts/truetype/dejavu')
def font(n,bold=False):
    return ImageFont.truetype(str(fonts/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')),n)
f={k:font(n,b) for k,n,b in [('h',31,True),('s',17,False),('l',20,True),('m',16,False),('x',13,False)]}
def frame(t):
    im=Image.new('RGB',(W,H),'#0b1829');d=ImageDraw.Draw(im)
    def txt(x,y,s,k='m',c='#eef5ff'):
        d.text((x,y),s,font=f[k],fill=c)
    txt(36,27,'Mesmo torque. Distâncias diferentes.','h')
    txt(37,81,'Rodas: raio 5 cm   •   torque total 0,10 N·m   •   modelo sem perdas','s','#afc4dc')
    txt(37,124,f'TEMPO  {t:.2f} s'.replace('.',','),'l','#ffd66b')
    d.rounded_rectangle((214,136,798,143),radius=4,fill='#273e58')
    d.rounded_rectangle((214,136,214+584*t,143),radius=4,fill='#ffd66b')
    orig,end=118,772
    for mass,yt,col in [(2,253,'#4bd4cb'),(4,381,'#ffae65')]:
        v=2*t/mass;x=t*t/mass
        txt(38,yt-89,f'{mass} kg de massa efetiva','l',col)
        txt(485,yt-87,f'x = {x*100:.1f} cm    v = {v:.2f} m/s'.replace('.',','),'s')
        d.line((orig,yt,end,yt),fill='#85a1bc',width=2)
        for i in range(6):
            tick=orig+(end-orig)*i/5
            d.line((tick,yt-5,tick,yt+7),fill='#87a1bc',width=2)
            txt(tick-13,yt+12,f'{10*i}', 'x','#bacde2')
        txt(end+12,yt+12,'cm','x','#bacde2')
        px=orig+(end-orig)*x/.5
        d.line((orig,yt,px,yt),fill=col,width=4)
        d.rounded_rectangle((px-43,yt-43,px+43,yt-20),radius=7,fill=col)
        for wheel in (px-26,px+26):
            d.ellipse((wheel-11,yt-23,wheel+11,yt-1),fill='#112539',outline='#f0f6ff',width=2)
            a=x/.05
            d.line((wheel,yt-12,wheel+8*math.sin(a),yt-12-8*math.cos(a)),fill=col,width=2)
        d.line((px,yt-43,px,yt+5),fill=col,width=1)
    txt(36,441,'Referência analítica  •  x = ½ a t²  •  marca vertical = posição da base','m','#afc4dc')
    return im

p=Path(__file__).parent
frames=[frame(i/29) for i in range(30)]
frames[-1].save(p/'mesmo-torque-distancias.png')
frames[0].save(p/'mesmo-torque-distancias.gif',save_all=True,append_images=frames[1:],duration=[80]*29+[1300],loop=0,optimize=True)
