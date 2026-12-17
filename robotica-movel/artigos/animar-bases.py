"""Ilustração cinemática esquemática, não é simulação física."""
from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFont
p=Path(__file__).parent
fd=Path('/usr/share/fonts/truetype/dejavu')
def font(n,b=False):
    return ImageFont.truetype(str(fd/('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf')),n)
fonts=[font(30,True),font(20,True),font(16),font(14)]
bg='#101e30'; white='#edf6ff'; slate='#a4b8ce'
colors=['#4bd4cb','#ffb368','#91baff','#e2a7ff']
def make(s):
    im=Image.new('RGB',(1000,660),bg); d=ImageDraw.Draw(im)
    def txt(x,y,t,k=2,c=white):d.text((x,y),t,font=fonts[k],fill=c)
    txt(30,19,'Quatro bases, quatro maneiras de mover',0)
    txt(32,66,'Leitura dos desenhos: do comando de cada roda até o movimento do chassi.',2,slate)
    cells=[(30,112),(510,112),(30,373),(510,373)]
    names=['01  Duas rodas diferenciais','02  Ackermann','03  Quatro rodas Mecanum','04  Duas pernas com rodas']
    caps=['Direita mais rápida → curva à esquerda','Roda dianteira interna esterça mais','Os roletes permitem deslocamento lateral','Vista lateral: a base reage à inclinação']
    for i,((x,y),name,cap,col) in enumerate(zip(cells,names,caps,colors)):
        d.rounded_rectangle((x,y,x+460,y+236),radius=15,fill='#18293e')
        txt(x+16,y+10,name,1,col);txt(x+16,y+196,cap,3,slate)
        o=(x+174,y+147)
        def world(q):
            return (o[0]+q[0],o[1]-q[1])
        def line(qs,color,width=3):
            d.line([world(q) for q in qs],fill=color,width=width)
        def circle(q,r,color):
            xx,yy=world(q);d.ellipse((xx-r,yy-r,xx+r,yy+r),fill=color)
        def poly(qs,col):
            d.polygon([world(q) for q in qs],fill=col)
        def arrow(a,b,col):
            phi=math.atan2(b[1]-a[1],b[0]-a[0]);c=math.cos(phi);sn=math.sin(phi)
            line([a,b],col,3)
            poly([b,(b[0]-9*c-5*sn,b[1]-9*sn+5*c),(b[0]-9*c+5*sn,b[1]-9*sn-5*c)],col)
        if i<3:
            # Vista superior. +x para direita no quadro; +y para cima.
            radius=(85,126,0)[i]; end=(.92,.78,0)[i]
            def pose(t):
                if i==2:return (0,63*t,0)
                a=t*end
                return (radius*math.sin(a),radius*(1-math.cos(a)),a)
            u,v,a=pose(s)
            line([pose(t/25)[:2] for t in range(26)],'#3c556e',2)
            line([pose(s*t/25)[:2] for t in range(26)],col,3)
            def trans(x,y):return(u+x*math.cos(a)-y*math.sin(a),v+x*math.sin(a)+y*math.cos(a))
            def rect(x,y,w,h,turn,colr):
                def loc(X,Y):return trans(x+X*math.cos(turn)-Y*math.sin(turn),y+X*math.sin(turn)+Y*math.cos(turn))
                poly([loc(-w,-h),loc(w,-h),loc(w,h),loc(-w,h)],colr)
                if i==2:
                    for k in (-4,0,4):
                        ksign=1 if (x*y)>0 else -1
                        line([loc(k-2*ksign,-4),loc(k+2*ksign,4)],col,1)
            rect(0,0,22,12,0,col)
            if i==0:
                for k in (-1,1):rect(0,k*15,11,4,0,white)
                circle(trans(18,0),2,bg)
            else:
                for bx in (-15,15):
                    for by in (-15,15):
                        turn=(.28 if by>0 else .22) if i==1 and bx>0 else 0
                        rect(bx,by,8,4,turn,white)
            arrow(trans(6,0),trans(34,0),white)
            if i==2:arrow((-42,0),(-42,65),col)
        else:
            # Esquema da reação; não representa trajetória calculada.
            g=math.sin(math.pi*s)
            shift=66*s
            line([(-85,-21),(125,-21)],'#58708a')
            circle((shift,0),17,'#7790a8')
            circle((shift,0),6,bg)
            hip=(shift+17*g,61)
            knee=(shift+22*g-11,29)
            line([(shift,0),knee,hip],col,7)
            line([hip,(hip[0]+10*g,85)],white,14)
            arrow((0,-31),(max(10,shift),-31),col)
    txt(32,627,'Animação didática • sem resultados de simulador • Mecanum em X; Ackermann com esterço dianteiro',3,slate)
    return im
frames=[make(i/27) for i in range(28)]
frames[-1].save(p/'quatro-bases.png')
frames[0].save(p/'quatro-bases.gif',save_all=True,append_images=frames[1:],duration=[85]*27+[1200],loop=0,optimize=True)
