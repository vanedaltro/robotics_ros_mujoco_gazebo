"""Representa a planta em quatro blocos e fecha a realimentação por fora."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

BG,INK,LINE='#f3f7fc','#122841','#c9d5e7'
BLUE,ORANGE,PURPLE,GREEN,GRAY='#145aa2','#a74b0e','#6744a9','#076e5e','#667284'
def font(n,b=False):
    try:return ImageFont.truetype('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf',n)
    except OSError:return ImageFont.load_default(size=n)
def draw(k=-1,f=0):
    im=Image.new('RGB',(1320,650),BG);d=ImageDraw.Draw(im)
    def text(x,y,s,n=21,c=INK,b=False,a='la'):
        d.text((x,y),s,font=font(n,b),fill=c,anchor=a)
    def rect(xy,fill='white',outline=LINE,r=12,w=2):
        d.rounded_rectangle(xy,r,fill=fill,outline=outline,width=w)
    def block(xy,s,sub,c,stage):
        x,y,z,_=xy
        rect(xy,'#eaf1fc' if k==stage else 'white',c,11,3 if k==stage else 2)
        text((x+z)//2,y+11,s,23,c,True,'mt')
        text((x+z)//2,y+43,sub,17,INK,False,'mt')
    def arr(pts,color,pulse=False,dashed=False):
        for a,b in zip(pts,pts[1:]):
            n=abs(b[0]-a[0])+abs(b[1]-a[1])
            if dashed:
                for j in range(0,n,12):
                    p=j/n;q=min(j+6,n)/n
                    d.line((a[0]+p*(b[0]-a[0]),a[1]+p*(b[1]-a[1]),a[0]+q*(b[0]-a[0]),a[1]+q*(b[1]-a[1])),fill=color,width=3)
            else:d.line([a,b],fill=color,width=4)
        x,y=pts[-1];u,v=pts[-2]
        if x>u: tri=[(x,y),(x-11,y-6),(x-11,y+6)]
        elif x<u: tri=[(x,y),(x+11,y-6),(x+11,y+6)]
        elif y>v: tri=[(x,y),(x-6,y-11),(x+6,y-11)]
        else: tri=[(x,y),(x-6,y+11),(x+6,y+11)]
        d.polygon(tri,fill=color)
        if pulse:
            sizes=[abs(b[0]-a[0])+abs(b[1]-a[1]) for a,b in zip(pts,pts[1:])];q=sum(sizes)*f
            for a,b,n in zip(pts,pts[1:],sizes):
                if q<=n or b==pts[-1]:
                    p=min(1,q/n);x=a[0]+p*(b[0]-a[0]);y=a[1]+p*(b[1]-a[1]);break
                q-=n
            d.ellipse((x-10,y-10,x+10,y+10),fill='white',outline=color,width=3)
            d.ellipse((x-5,y-5,x+5,y+5),fill=color)
    def sumat(x,y):
        d.ellipse((x-22,y-22,x+22,y+22),fill='white',outline=INK,width=2)
        text(x,y,'Σ',25,INK,True,'mm')
    text(28,19,'ROBÓTICA MÓVEL · 03',17,BLUE,True)
    text(28,49,'A, B, C e D como blocos da planta',40,INK,True)
    text(29,103,'O retorno roxo é interno ao modelo; o verde leva a medida ao controlador.',23)
    rect((398,153,1200,470),'#f8faff',LINE,r=15)
    text(424,164,'PLANTA · MODELO DO CARRINHO',19,BLUE,True)
    text(40,274,'r: meta',20,BLUE,True)
    text(88,290,'+',20,BLUE,True);text(143,348,'−',20,GREEN,True)
    text(159,298,'e',18,BLUE,True);text(387,298,'u',19,ORANGE,True)
    block((200,286,366,356),'Controle P','e = r − y medida',BLUE,0)
    block((438,287,543,356),'B','[0  10]ᵀ',ORANGE,1)
    block((612,287,792,356),'∫ dt','taxa ṡ → estado s',BLUE,2)
    block((862,287,989,356),'C','[0  1]',GREEN,3)
    block((632,387,821,454),'A','[0  1; 0  −0,5]',PURPLE,2)
    block((733,200,934,265),'D = 0','D · u = 0',GRAY,5)
    sumat(125,322);sumat(572,322);sumat(1115,322)
    text(548,289,'+',17,ORANGE,True);text(581,352,'+',17,PURPLE,True)
    text(1090,287,'+',17,GREEN,True);text(1124,278,'+',17,GRAY,True)
    text(595,283,'ṡ',19,BLUE,True,'mm');text(821,298,'s',19,BLUE,True,'mm')
    text(1180,294,'y = v',20,GREEN,True)
    for pts,c,on in [
        ([(50,322),(103,322)],BLUE,k==0), ([(147,322),(200,322)],BLUE,k==0),
        ([(366,322),(438,322)],ORANGE,k==1), ([(543,322),(550,322)],ORANGE,k==1),
        ([(594,322),(612,322)],BLUE,k==2), ([(792,322),(862,322)],BLUE,k==3),
        ([(989,322),(1093,322)],GREEN,k==3), ([(1137,322),(1258,322)],GREEN,k==3),
        ([(829,322),(829,421),(821,421)],PURPLE,k==2),
        ([(632,421),(572,421),(572,344)],PURPLE,k==2),
        ([(1231,322),(1231,509),(125,509),(125,344)],GREEN,k==4)]:
        arr(pts,c,on)
    arr([(424,322),(424,232),(733,232)],GRAY,dashed=True)
    arr([(934,232),(1115,232),(1115,300)],GRAY,dashed=True)
    for x,y,c in [(424,322,ORANGE),(829,322,BLUE),(1231,322,GREEN)]:
        d.ellipse((x-4,y-4,x+4,y+4),fill=c)
    text(300,477,'Malha externa: y volta à entrada negativa · sensor ideal neste desenho',20,GREEN,True)
    rect((25,544,1295,626))
    notes=[
        ('Comparador externo','A meta entra pelo + e a velocidade medida volta pelo −.'),
        ('Entrada na planta','B multiplica o torque u. O somador interno soma Bu e As.'),
        ('Dinâmica e integração','De s volta As. O integrador transforma ṡ em s = [posição, velocidade], com estado inicial s₀.'),
        ('Saída','C = [0  1] seleciona velocidade. D = 0: o torque não tem efeito direto sobre y.'),
        ('Fecha o controle','y retorna à entrada − do primeiro somador; isso é diferente do caminho interno por A.')]
    n,p=notes[k] if k>=0 else ('Duas voltas, papéis diferentes','As realimenta a dinâmica interna; y realimenta o controlador. O ramo de D é zero neste exemplo.')
    text(45,557,n,22,BLUE,True);text(45,588,p,20)
    return im

out=Path(sys.argv[1] if len(sys.argv)>1 else '.');out.mkdir(parents=True,exist_ok=True)
draw().save(out/'ep03-blocos-abcd.png',optimize=True)
frames=[draw(k,i/4) for k in range(5) for i in range(5)]
frames[0].save(out/'ep03-blocos-abcd.gif',save_all=True,append_images=frames[1:],duration=[100 if i%5<4 else 800 for i in range(25)],loop=0,optimize=True)
