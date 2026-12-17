"""Ilustra geometria e trajetórias exatas do diferencial. Requer Pillow."""
import argparse
from math import cos, sin, pi
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
W,H=1200,675
BG,INK,LINE='#f3f7fc','#132a46','#c5d4e8'
E,D,G='#1558a1','#a44713','#087260'
R,B=.05,.30
def font(n,b=False):
    try:return ImageFont.truetype('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf',n)
    except OSError:return ImageFont.load_default(size=n)
def fmt(x,d=2):
    if abs(x)<.5*10**-d:x=0.
    return f'{x:.{d}f}'.replace('.',',')
def pose(l,r,t):
    v,w=R*(l+r)/2,R*(r-l)/B
    if abs(w)<1e-12:return v*t,0.,0.
    return v/w*sin(w*t),v/w*(1-cos(w*t)),w*t
def paint():
    im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im)
    def tx(x,y,s,n=22,c=INK,b=False,a='la'):
        d.text((x,y),s,font=font(n,b),fill=c,anchor=a)
    def box(p,c='white',o=LINE):
        d.rounded_rectangle(p,14,fill=c,outline=o,width=2)
    def line(pts,c=LINE,w=2):d.line(pts,fill=c,width=w,joint='curve')
    return im,d,tx,box,line
def arrow(d,a,b,c,w=3):
    from math import atan2
    x,y=b;th=atan2(y-a[1],x-a[0]);d.line([a,b],fill=c,width=w)
    d.polygon([b,(x-10*cos(th-.6),y-10*sin(th-.6)),(x-10*cos(th+.6),y-10*sin(th+.6))],fill=c)
def vehicle(d,x,y,th,scale=1):
    def p(q):
        a,b=q
        return x+scale*(a*cos(th)-b*sin(th)),y-scale*(a*sin(th)+b*cos(th))
    def poly(points,fill,outline=None):d.polygon([p(q) for q in points],fill=fill,outline=outline)
    poly([(-49,-35),(49,-35),(68,-20),(68,20),(49,35),(-49,35)],'#d6e5f8','#376587')
    poly([(-40,38),(40,38),(40,52),(-40,52)],E)
    poly([(-40,-38),(40,-38),(40,-52),(-40,-52)],D)
    q=p((0,0));d.ellipse((q[0]-4,q[1]-4,q[0]+4,q[1]+4),fill=INK)
    arrow(d,p((0,0)),p((58,0)),G)
def geometry():
    im,d,t,box,line=paint()
    t(32,22,'ROBÓTICA MÓVEL · 04',17,E,True)
    t(32,56,'Da rotação das rodas à velocidade do robô',38,INK,True)
    t(34,114,'Rodas motrizes no mesmo eixo · vista superior · centro do eixo é a origem da base',21)
    box((32,163,580,555));box((607,163,1168,555))
    t(56,183,'A geometria que entra na conta',27,E,True)
    # Use an explicit dimension between the two rolling centerlines.
    x,y,s=284,374,1.65
    vehicle(d,x,y,0,s)
    for yy in (300,448):
        line([(151,yy),(213,yy)],LINE,2);line([(217,yy),(359,yy)],'#8da4c2',1)
    arrow(d,(152,374),(152,300),INK);arrow(d,(152,374),(152,448),INK)
    t(139,352,'b = 30 cm',18,INK,True,'ra')
    t(385,280,'Esquerda · ωE',20,E,True);t(386,313,'2 rad/s',18,E)
    t(385,429,'Direita · ωD',20,D,True);t(386,462,'4 rad/s',18,D)
    t(348,348,'+x frente',17,G,True)
    arrow(d,(284,370),(284,318),G);t(290,322,'+y',17,G,True)
    t(55,499,'Raio r = 5 cm · O = ponto médio do eixo',18)
    t(631,183,'A matriz roda → chassi',27,E,True)
    t(638,247,'v = (r/2) · ωE + (r/2) · ωD',26,INK,True)
    t(638,306,'w = (−r/b) · ωE + (r/b) · ωD',26,INK,True)
    t(638,374,'Média das velocidades das rodas → translação',19,G)
    t(638,414,'Diferença direita − esquerda → guinada',19,G)
    t(638,484,'v = 0,15 m/s       w = +1/3 rad/s',25,INK,True)
    t(32,610,'Cada v_roda = r·ω. Posições em metros, velocidades angulares em rad/s. Sem patinagem.',20)
    return im
def frame(k):
    a=k/24
    im,d,t,box,line=paint();t(31,24,'ROBÓTICA MÓVEL · 04',17,E,True)
    t(31,55,'Duas rodas: reta, giro no lugar e curva',40,INK,True)
    t(31,116,'Mesma geometria, três pares de velocidades · modelo ideal sem patinagem',22)
    cases=[('Reta',2,2,3.,'Mesmo sentido, mesma velocidade'),
           ('Giro no lugar',-3,3,pi/2,'Velocidades opostas, v = 0'),
           ('Curva de 90°',2,4,3*pi/2,'A roda direita percorre mais')]
    for i,(name,le,ri,T,desc) in enumerate(cases):
        x0=31+i*392;box((x0,163,x0+360,593))
        t(x0+20,186,name,27,E,True)
        t(x0+20,228,f'ωE = {le:+d}     ωD = {ri:+d} rad/s',19)
        scale=280;ox=x0+76;oy=480
        arrow(d,(ox,oy),(ox+225,oy),'#8ba3bf');arrow(d,(ox,oy),(ox,oy-182),'#8ba3bf')
        t(ox+231,oy-10,'x',16);t(ox-12,oy-203,'y',16)
        path=[]
        for j in range(k+1):
            x,y,h=pose(le,ri,T*j/24);path.append((ox+scale*x,oy-scale*y))
        if len(path)>1:line(path,G,4)
        x,y,h=pose(le,ri,T*a);vehicle(d,ox+scale*x,oy-scale*y,h,.52)
        if i==2:
            target=(ox+scale*.45,oy-scale*.45)
            d.ellipse((target[0]-4,target[1]-4,target[0]+4,target[1]+4),outline=G,width=2)
        t(x0+20,524,f'x = {fmt(x)} m    y = {fmt(y)} m    θ = {fmt(h*180/pi,0)}°',17,INK,True)
        t(x0+20,557,desc,16,G)
    t(32,626,'Vista de cima · eixo local +x para a frente · os três trechos têm durações diferentes.',19)
    return im
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('saida',type=Path);out=p.parse_args().saida
    out.mkdir(exist_ok=True,parents=True)
    assert all(abs(a-b)<1e-10 for a,b in zip(pose(2,4,3*pi/2),(.45,.45,pi/2)))
    geometry().save(out/'ep04-matriz-rodas.png',optimize=True)
    frames=[frame(k) for k in range(25)]
    frames[0].save(out/'ep04-reta-giro-curva.gif',save_all=True,append_images=frames[1:],duration=[700]+[130]*23+[1200],loop=0,optimize=True)
    frames[-1].save(out/'ep04-reta-giro-curva-final.png',optimize=True)
if __name__=='__main__':main()
