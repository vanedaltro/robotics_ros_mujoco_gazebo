from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import math
home=Path('/usr/share/fonts/truetype/dejavu')
def font(n,b=False):return ImageFont.truetype(str(home/('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf')),n)
def setup(title,sub):
    im=Image.new("RGB",(1000,500),"#101e30"); d=ImageDraw.Draw(im)
    def txt(x,y,s,n=20,c='#edf6ff',b=False):d.text((x,y),s,font=font(n,b),fill=c)
    def arrow(a,b,c):
        d.line((a,b),fill=c,width=4); q=math.atan2(b[1]-a[1],b[0]-a[0]); x,y=b
        d.polygon([b,(x-13*math.cos(q-.45),y-13*math.sin(q-.45)),(x-13*math.cos(q+.45),y-13*math.sin(q+.45))],fill=c)
    txt(38,31,title,37,b=True);txt(41,91,sub,20,'#a4b8ce')
    return im,d,txt,arrow
cyan='#4bd4cb'; sun='#ffb368'; violet='#e2a7ff'
im,d,t,a=setup('O peso se divide entre os eixos','Mesmo peso total, duas posições do centro de massa')
for i in range(2):
    x=39+471*i;y=154
    d.rounded_rectangle((x,y,x+450,y+285),radius=16,fill='#192b41')
    t(x+19,y+14,('Peso mais atrás','Peso mais à frente')[i],22,b=True)
    d.line((x+45,y+207,x+401,y+207),fill='#8198ad',width=3)
    d.rounded_rectangle((x+81,y+146,x+362,y+177),radius=5,fill='#6e8eaf')
    for wheel in [x+105,x+335]:
        d.ellipse((wheel-17,y+172,wheel+17,y+206),fill='#0b1829',outline='#c3d7ee',width=2)
    center=x+(182,258)[i]
    a((center,y+65),(center,y+141),sun);t(center+9,y+68,'30 N',16,sun,b=True)
    for j,(px,v) in enumerate(zip((x+105,x+335),((20,10),(10,20))[i])):
        a((px,y+200),(px,y+200-4*v),cyan);t(px-18,y+218,('trás','frente')[j],16,'#bcd0e1')
        t(px-19,y+244,f'{v} N',22,cyan,b=True)
t(43,455,'Exemplo estático • entre-eixos de 60 cm •  N_frente × 0,60 = peso × distância ao eixo traseiro',17,'#a4b8ce')
im.save(Path(__file__).with_name('forcas-no-chao.png'))

im,d,t,a=setup('O que entra em A, B, C e D?','Exemplo em linha reta: duas variáveis de estado e uma entrada')
def rect(x,y,w,h,title,sub,c):
    d.rounded_rectangle((x,y,x+w,y+h),radius=11,fill='#192b41',outline=c,width=2)
    t(x+14,y+11,title,21,c,b=True);t(x+14,y+44,sub,16)
rect(40,150,200,78,'Entrada u','torque nas rodas',sun)
rect(310,150,320,78,'Estado s = [x, v]','posição e velocidade',cyan)
rect(712,150,240,78,'Saída y','posição medida',violet)
a((240,189),(309,189),sun);t(262,149,'B',24,sun,b=True)
a((630,189),(711,189),violet);t(656,149,'C',24,violet,b=True)
d.line((470,228,470,272,332,272),fill=cyan,width=3);a((332,272),(332,232),cyan)
t(364,277,'A: o estado muda com o tempo',18,cyan)
t(45,345,'ẋ = v      v̇ = −(b/m)·v + u/(r·m)',27,b=True)
t(45,395,'D = 0: o torque muda a aceleração, não a posição no mesmo instante.',19,slate if False else '#a4b8ce')
t(45,445,'Na equação, m é a massa efetiva. A matriz de pose é outra: ela localiza o robô.',17,'#a4b8ce')
im.save(Path(__file__).with_name('espaco-de-estados.png'))
