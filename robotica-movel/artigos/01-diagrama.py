from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
p=Path('/usr/share/fonts/truetype/dejavu')
def f(n,b=False):return ImageFont.truetype(str(p/('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf')),n)
im=Image.new('RGB',(1150,470),'#101e30')
d=ImageDraw.Draw(im)
def txt(x,y,s,n=19,c='#ecf5ff',b=False):d.text((x,y),s,font=f(n,b),fill=c)
txt(37,28,'Do torque à matriz da base',37,b=True)
txt(39,88,'Exemplo: partida do repouso, 2 kg de massa efetiva, sem perdas',21,'#a4b8ce')
cards=[('1 · Motor','τ = 0,10 N·m','Somamos as duas rodas','#ffb368'),('2 · Força','F = 2 N','Dividimos pelo raio','#ffd970'),('3 · Aceleração','a = 1 m/s²','Dividimos pela massa','#4bd4cb'),('4 · Posição em 1 s','x = 0,50 m','Acumulamos no tempo','#91baff')]
for i,(title,number,action,col) in enumerate(cards):
    x=38+277*i;y=144
    d.rounded_rectangle((x,y,x+243,y+149),radius=14,fill='#192b41',outline=col,width=2)
    txt(x+14,y+14,title,19,col,True);txt(x+14,y+56,number,22,b=True);txt(x+14,y+106,action,15,'#a4b8ce')
    if i<3:txt(x+247,y+52,'→',25,'#a4b8ce',True)
d.rounded_rectangle((38,324,1112,416),radius=12,fill='#192b41')
txt(58,341,'Na matriz T da base',22,'#91baff',True)
txt(58,378,'Última coluna = [0,50; 0; 0; 1]ᵀ. O braço não mexeu: só o chassi mudou de posição.',19)
im.save(Path(__file__).with_name('torque-ate-matriz.png'))
