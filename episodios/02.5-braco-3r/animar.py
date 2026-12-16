"""Renderiza a cinemática em projeção isométrica e as quatro matrizes."""
from math import cos, sin, pi, radians
from pathlib import Path
import subprocess
from PIL import Image, ImageDraw, ImageFont
from braco_3r import transforms, fk, origins

ROOT=Path(__file__).resolve().parent
ASSETS=ROOT/'assets'
BG='#0b1525'; PANEL='#14243b'; MAT='#0d1b2f'; WHITE='#f3f6ff'; MUTED='#b7c7dd'; GRID='#263a53'
COLORS=('#bfacff','#56e7c6','#ffc778')
F='/usr/share/fonts/truetype/dejavu/DejaVuSans'
from functools import lru_cache
@lru_cache
def font(n,b=False):
    return ImageFont.truetype(F+('-Bold' if b else '')+'.ttf',n)

def render(q, phase, highlight=None):
    im=Image.new('RGB',(1440,900),BG); d=ImageDraw.Draw(im)
    def txt(x,y,s,n=22,c=WHITE,b=False,a=None):
        d.text((x,y),s,font=font(n,b),fill=c,anchor=a)
    def box(x,y,w,h,c=PANEL,r=18,outline=None):
        d.rounded_rectangle((x,y,x+w,y+h),r,fill=c,outline=outline,width=3 if outline else 1)
    def dot(p,r,c):
        x,y=p; d.ellipse((x-r,y-r,x+r,y+r),fill=c)
    def project(p):
        x,y,z=p
        return (320+620*(.787*x-.617*y),680+620*(.350*x+.446*y-.824*z))
    def seg(p,e,c,w=4):
        d.line((project(p),project(e)),fill=c,width=w)
    def axis(p,u,c,word=None):
        a,b=project(p),project(u)
        d.line((a,b),fill=c,width=4)
        dx,dy=b[0]-a[0],b[1]-a[1]; n=(dx*dx+dy*dy)**.5
        if n:
            x,y=dx/n,dy/n
            d.polygon([b,(b[0]-12*x+5*y,b[1]-12*y-5*x),(b[0]-12*x-5*y,b[1]-12*y+5*x)],fill=c)
        if word: txt(b[0]+7,b[1]-8,word,20,c,True)
    txt(40,24,'ROBÓTICA DO ZERO / EPISÓDIO 2.5',22,COLORS[0],True)
    txt(40,61,'Um braço 3D, três juntas, quatro matrizes',46,WHITE,True)
    txt(41,123,'A mesma cor liga cada junta ao seu fator. A última coluna do produto dá a ponta.',24,MUTED)
    box(36,172,602,676)
    txt(58,192,'O ROBÔ',24,WHITE,True)
    txt(58,228,phase,21,MUTED)
    for i in range(-3,4):
        v=.1*i
        seg((-.3,v,0),(.3,v,0),GRID,2)
        seg((v,-.3,0),(v,.3,0),GRID,2)
    base,shoulder,elbow,tip=origins(q)
    a=radians(q[0])
    # Disco da base, na horizontal. A coluna de 10 cm é fixa.
    def disc(z):
        return [project((.075*cos(j*2*pi/96),.075*sin(j*2*pi/96),z)) for j in range(97)]
    d.polygon(disc(.013),fill='#423b68'); d.line(disc(.017),fill=COLORS[0],width=3)
    seg(base,shoulder,'#342d57',28);seg(base,shoulder,COLORS[0],10)
    for origin,end,col in [(shoulder,elbow,COLORS[1]),(elbow,tip,COLORS[2])]:
        seg(origin,end,'#07111e',24);seg(origin,end,col,14)
    axis(base,(.13,0,0),'#f4a8a7','x');axis(base,(0,.145,0),'#a3f3cc','y')
    axis(shoulder,(0,0,.235),COLORS[0],'z')
    seg(shoulder,(.09*cos(a),.09*sin(a),.10),COLORS[0],7)
    for p,c in [(shoulder,COLORS[1]),(elbow,COLORS[2])]:
        # -y local é horizontal e gira junto com a base.
        axis(p,(p[0]+.095*sin(a),p[1]-.095*cos(a),p[2]),c)
    for p,c,n in [(base,COLORS[0],11),(shoulder,COLORS[1],12),(elbow,COLORS[2],12),(tip,WHITE,8)]:
        dot(project(p),n+3,'#07111e');dot(project(p),n,c)
    # Callouts externos evitam sobrepor os rótulos quando dois elos se alinham.
    labels=[('1  Base • eixo z',COLORS[0],base,(58,278)),
            ('2  Ombro • eixo −y local',COLORS[1],shoulder,(58,320)),
            ('3  Cotovelo • eixo −y local',COLORS[2],elbow,(58,362))]
    for label,c,p,xy in labels:
        # Destaque da etapa sem depender só da cor.
        txt(*xy,label,20,c,True)
    for idx,(p,c,offset) in enumerate([(base,COLORS[0],(20,19)),(shoulder,COLORS[1],(25,-12)),(elbow,COLORS[2],(-24,-17))],1):
        x,y=project(p); u,v=x+offset[0],y+offset[1]
        d.line([(x,y),(u,v)],fill=c,width=2); dot((u,v),12,c)
        txt(u,v,str(idx),15,BG,True,'mm')
    txt(57,793,'h = 0,10 m   ·   L₁ = 0,30 m   ·   L₂ = 0,20 m',20,MUTED)
    txt(58,820,'Vista 3D em projeção fixa. Eixos horizontais acompanham a base.',16,MUTED)
    mats=(*transforms(q),fk(q))
    names=[
        ('A₁  BASE','Tz(h) · Rz(q₁)','q₁ no giro em z   |   h em (3,4)'),
        ('A₂  OMBRO','Ry(−q₂) · Tx(L₁)','q₂ nos senos e cossenos   |   p = R · [L₁, 0, 0]ᵀ'),
        ('A₃  COTOVELO','Ry(−q₃) · Tx(L₂)','q₃ nos senos e cossenos   |   p = R · [L₂, 0, 0]ᵀ'),
        ('T₀₃  POSE DA PONTA','A₁ × A₂ × A₃','coluna 4: x, y, z na base, em metros')]
    for i,(m,(name,formula,hint)) in enumerate(zip(mats,names)):
        x=658+(i%2)*379; y=172+(i//2)*345
        color=(*COLORS,WHITE)[i]; w=365
        box(x,y,w,331,outline=color if highlight==i else None)
        txt(x+17,y+15,name,22,color,True)
        txt(x+17,y+53,formula,25,WHITE,True)
        sx,sy=x+53,y+105
        box(sx-27,sy-7,188,124,MAT,9)
        box(sx+169,sy-7,74,124,'#343042',9)
        for boundary,sgn in [(sx-34,1),(sx+249,-1)]:
            d.line([(boundary+sgn*10,sy-11),(boundary,sy-11),(boundary,sy+122),(boundary+sgn*10,sy+122)],fill=color,width=3)
        for row in range(4):
            for c in range(4):
                value=m[row][c]; value=0 if abs(value)<.005 else value
                col=(WHITE if i==3 else color) if c==3 and row<3 else (MUTED if row==3 else WHITE)
                txt(sx+62*c,sy+31*row,f'{value:.2f}',21,col,True,'mt')
        txt(x+18,y+240,hint,12 if i in (1,2) else 17,MUTED)
        if i<3: txt(x+17,y+277,f'{("q₁","q₂","q₃")[i]} = {q[i]:.0f}°',28,color,True)
        else:
            pos='; '.join(f'{v:.2f}'.replace('.',',') if abs(v)>=.005 else '0,00' for v in tip)
            txt(x+17,y+277,f'({pos}) m',24,color,True)
    txt(40,872,'Vetores-coluna   •   ângulos pela regra da mão direita   •   valores arredondados na animação',16,MUTED)
    return im

STAGES=[
 ((0,0,0),(90,0,0),24,'1 de 4 · a base gira 90°',0),
 ((90,0,0),(90,40,0),24,'2 de 4 · o ombro levanta os dois elos',1),
 ((90,40,0),(90,40,65),24,'3 de 4 · o cotovelo gira no eixo local',2),
 ((90,40,65),(90,0,90),24,'4 de 4 · pose da conta à mão',3),
 ((90,0,90),(90,0,90),24,'4 de 4 · ponta em (0; 30; 30) cm',3),
 ((90,0,90),(0,0,0),25,'Voltando à pose inicial',None),
]
def main():
    ASSETS.mkdir(exist_ok=True)
    render((90,0,90),'Pose da conta à mão: q₁ = 90°, q₂ = 0°, q₃ = 90°',3).save(ASSETS/'braco-3r-matrizes.png')
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1440x900','-r','18','-i','-',
                        '-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',str(ASSETS/'braco-3r-matrizes.mp4')],stdin=subprocess.PIPE)
    for a,b,n,phase,i in STAGES:
        for k in range(n):
            t=k/(n-1); w=t*t*(3-2*t)
            im=render(tuple(x+(y-x)*w for x,y in zip(a,b)),phase,i)
            p.stdin.write(im.tobytes())
    p.stdin.close()
    if p.wait(): raise RuntimeError('ffmpeg falhou')
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(ASSETS/'braco-3r-matrizes.mp4'),
                    '-vf','fps=9,scale=1024:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=72:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle',
                    '-loop','0','-gifflags','+transdiff',str(ASSETS/'braco-3r-matrizes.gif')],check=True)
if __name__=='__main__':
    main()
