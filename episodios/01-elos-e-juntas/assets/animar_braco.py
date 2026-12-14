"""Gera o GIF do braço 2R. Requer Pillow: python -m pip install Pillow."""
from math import cos, radians, sin, pi
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent
W,H = 840,472
NAVY='#0c1830'; CARD='#152744'; TXT='#f5f8ff'; DIM='#aebfdb'
BLUE='#81b5ff'; MINT='#7de4c1'; ORANGE='#ffb174'; GRID='#293d59'
try:
    regular = 'DejaVuSans.ttf'
    heavy = 'DejaVuSans-Bold.ttf'
    ImageFont.truetype(regular, 20)
except OSError:
    regular = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    heavy = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(size,bold=False):return ImageFont.truetype(heavy if bold else regular,size)
def lerp(a,b,t):return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
# Mesma escala nos dois eixos, para não deformar ângulos.
def pt(x,y):return (86+x*5.2,303-y*5.2)
def coord(x):return f'{0 if abs(x)<.05 else x:0.1f}'.replace('.',',')
def curva(draw,cx,cy,rad,a,b):
    if abs(b-a)<1:return
    seq=[a+(b-a)*i/24 for i in range(25)]
    draw.line([(cx+rad*cos(radians(q)),cy-rad*sin(radians(q))) for q in seq],fill=ORANGE,width=3)
def pose(a,b):
    e=(30*cos(radians(a)),30*sin(radians(a)))
    p=(e[0]+20*cos(radians(a+b)),e[1]+20*sin(radians(a+b)))
    return e,p
def frame(a,b):
    im=Image.new('RGB',(W,H),NAVY);d=ImageDraw.Draw(im)
    def tip(x,y,t,sz=16,c=TXT,bd=False):d.text((x,y),t,font=font(sz,bd),fill=c)
    tip(29,20,'ROBÓTICA DO ZERO  /  01',16,MINT,True)
    tip(29,44,'Onde está a ponta do braço?',32,TXT,True)
    d.rounded_rectangle((25,96,477,422),radius=20,fill=CARD)
    d.rounded_rectangle((498,96,815,422),radius=20,fill=CARD)
    for y in range(-10,31,10):
        yy=pt(0,y)[1];d.line((56,yy,447,yy),fill=GRID,width=1)
    for x in range(0,51,10):
        xx=pt(x,0)[0];d.line((xx,111,xx,399),fill=GRID,width=1)
    bx,by=pt(0,0)
    d.line((53,by,452,by),fill=DIM,width=2);d.polygon([(452,by),(443,by-5),(443,by+5)],fill=DIM)
    d.line((bx,111,bx,399),fill=DIM,width=2);d.polygon([(bx,111),(bx-5,120),(bx+5,120)],fill=DIM)
    tip(422,by+9,'+x',15,DIM,True);tip(bx+8,111,'+y',15,DIM,True)
    e,p=pose(a,b); ex,ey=pt(*e);px,py=pt(*p)
    for fixed,start,end,vertical in [(px,py,by,True),(py,bx,px,False)]:
        lo,hi=sorted((start,end))
        for v in range(round(lo),round(hi),11):
            k=min(v+5,hi)
            d.line((fixed,v,fixed,k) if vertical else (v,fixed,k,fixed),fill=DIM,width=2)
    curva(d,bx,by,26,0,a);curva(d,ex,ey,27,a,a+b)
    d.line((bx,by,ex,ey),fill=BLUE,width=10)
    d.line((ex,ey,px,py),fill=MINT,width=10)
    for cx,cy,r in ((bx,by,8),(ex,ey,8),(px,py,9)):
        d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=ORANGE)
    tip(520,117,'ÂNGULOS DAS JUNTAS',15,DIM,True)
    tip(520,149,f'Ombro       q₁ {a:+05.1f}°'.replace('.',','),22,BLUE,True)
    tip(520,190,f'Cotovelo  q₂ {b:+05.1f}°'.replace('.',','),22,MINT,True)
    tip(520,234,'q₂ é relativo ao primeiro elo.',15,DIM)
    d.line((520,273,791,273),fill=GRID,width=2)
    tip(520,296,'POSIÇÃO DA PONTA',15,DIM,True)
    tip(520,328,f'x = {coord(p[0])} cm',25,BLUE,True)
    tip(520,370,f'y = {coord(p[1])} cm',25,MINT,True)
    tip(35,444,'Elo 1: 30 cm    ·    Elo 2: 20 cm    ·    Linhas pontilhadas: projeções em x e y',15,DIM)
    return im
# Os marcos de 0°/90° e 90°/−90° são os dois exemplos resolvidos à mão.
keyframes=[(0,0),(0,90),(90,-90),(0,-90),(0,0)]
assert all(abs(a-b)<1e-9 for a,b in zip(pose(0,90)[1],(30,20)))
assert all(abs(a-b)<1e-9 for a,b in zip(pose(90,-90)[1],(20,30)))
def main():
    video=[];gifs=[];dur=[]
    for start,end in zip(keyframes,keyframes[1:]):
        video.append(frame(*start))
        gifs.append(video[-1]);dur.append(960)
        for step in range(1,15):
            t=step/15;s=(1-cos(pi*t))/2
            video.append(frame(*lerp(start,end,s)))
            gifs.append(video[-1]);dur.append(80)
    video[0].save(OUT/'previa.png')
    gifs[0].save(OUT/'braco-animado.gif',save_all=True,append_images=gifs[1:],duration=dur,loop=0,optimize=True,disposal=1)
    import sys
    if '--quadros' in sys.argv:
        (OUT/'quadros').mkdir(exist_ok=True)
        n=0
        for i,img in enumerate(video):
            for _ in range(12 if i%15==0 else 1):
                img.save(OUT/'quadros'/f'{n:04}.png')
                n+=1
if __name__=='__main__':main()
