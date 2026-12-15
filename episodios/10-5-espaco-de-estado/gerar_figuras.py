"""Ilustrações e GIF gerados a partir das mesmas funções do laboratório."""
from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFont
from lab import run, Q0, fk, jac, L1, DT, np

OUT = Path(__file__).with_name("figuras")
OUT.mkdir(exist_ok=True)
BG="#0c1727"; CARD="#14243b"; WHITE="#eff7ff"; MUTED="#a8bbcf"
TEAL="#60e2d3"; GOLD="#ffcc78"; PINK="#fca5c3"; DIM="#38516a"
FONT=Path("/usr/share/fonts/truetype/dejavu")
def f(n,b=False): return ImageFont.truetype(str(FONT/("DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf")),n)
def canvas(w,h): 
    im=Image.new("RGB",(w,h),BG)
    return im,ImageDraw.Draw(im)
def t(d,x,y,s,n=20,c=WHITE,b=False): d.text((x,y),s,font=f(n,b),fill=c)
def box(d,xy): d.rounded_rectangle(xy,18,fill=CARD,outline=DIM,width=2)
def dot(d,x,y,c,r=7): d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def header(d,ttl,sub):
    t(d,31,21,"ROBÓTICA DO ZERO   /   EP. 10.5",16,TEAL,True)
    t(d,30,48,ttl,37,WHITE,True)
    t(d,31,99,sub,18,MUTED)
def arm(d,pts,c,width=7):
    d.line(pts,fill=c,width=width,joint="curve")
    for x,y in pts: dot(d,x,y,c,6)

im,d=canvas(970,555)
header(d,"Do torque à ponta do braço","Onde cada medida entra nas matrizes de espaço de estado")
for x,ttl,c,l1,l2 in [(32,"ESTADO  x",TEAL,"q: ângulo da junta","ω: velocidade angular"),(342,"ENTRADA  u",GOLD,"Δτ: torque adicional","Motor = 0,44145 + Δτ"),(652,"SAÍDA  y",PINK,"q: leitura do encoder","p: posição da ponta")]:
    box(d,(x,146,x+286,282))
    t(d,x+17,161,ttl,23,c,True);t(d,x+17,206,l1,18);t(d,x+17,240,l2,18,MUTED)
box(d,(32,302,938,515))
t(d,55,324,"Δx[k+1] = A · Δx[k] + B · Δu[k]",27,WHITE,True)
t(d,56,365,"A avança a posição e a velocidade. B aplica o efeito do torque.",21,MUTED)
t(d,55,425,"Δy[k] = C · Δx[k] + D · Δu[k]",27,WHITE,True)
t(d,56,467,"C escolhe o que observamos. D = 0 para posição neste modelo.",21,MUTED)
im.save(OUT/"matrizes.png",optimize=True)

im,d=canvas(970,610)
header(d,"Onde entra o Jacobiano?","Os ângulos mudam nas juntas. O produto J · Δq diz como a ponta começa a mudar.")
box(d,(31,145,450,579));box(d,(469,145,938,579))
d.line((71,477,420,477),fill=DIM,width=2); d.line((81,540,81,200),fill=DIM,width=2)
t(d,424,461,"x",18);t(d,63,176,"y",18)
def point(p): return 81+665*p[0],477-665*p[1]
def pts(q): return [point((0,0)),point((L1*math.cos(q[0]),L1*math.sin(q[0]))),point(fk(q))]
q=Q0; dq=np.array([.6,-.3]); origin=fk(q); exact=fk(q+dq); aprox=origin+jac(q)@dq
arm(d,pts(q),MUTED,5);arm(d,pts(q+dq),TEAL)
x,y=point(aprox); ex,ey=point(exact);d.line((x,y,ex,ey),fill=GOLD,width=2);dot(d,x,y,GOLD,8)
t(d,91,490,"q₁: ombro",18,WHITE,True);d.line((253,378,271,359,314,359), fill=MUTED,width=2); t(d,271,331,"q₂: cotovelo",17,MUTED)
t(d,91,548,"Referência",14,MUTED,True);t(d,191,548,"Ponta exata",14,TEAL,True);t(d,301,548,"Tangente",14,GOLD,True)
t(d,490,166,"q₀ = [30°, −60°]",23,WHITE,True)
t(d,490,217,"x do estado:  [ Δq₁  Δq₂ | Δω₁  Δω₂ ]",20,WHITE)
t(d,490,269,"C = [ J(q₀) | 0 ]",27,WHITE,True)
t(d,490,318,"J = [ −0,0500    +0,1000 ]",22,TEAL)
t(d,490,355,"      [ +0,4330    +0,1732 ]",22,TEAL)
t(d,490,401,"Coluna 1: efeito de mexer q₁.",19,MUTED)
t(d,490,435,"Coluna 2: efeito de mexer q₂.",19,MUTED)
t(d,490,484,"Erro com Δq = [0,60; −0,30] rad:",19,WHITE,True)
t(d,490,518,"57,74 mm entre a tangente e a ponta.",19,GOLD)
im.save(OUT/"jacobiano-2r.png",optimize=True)

series=[run([0.,w],0.,40)[:,0,:] for w in (.6,-.6)]
frames=[]
for i in range(41):
    im,d=canvas(740,416)
    t(d,23,14,"O MESMO ÂNGULO, DOIS FUTUROS",26,WHITE,True)
    t(d,24,51,f"t = {i*10:03d} ms   |   mesmo torque: 0,44145 N·m",16,MUTED)
    for j,c in enumerate((TEAL,GOLD)):
        x=22+j*353; y=91; box(d,(x,y,x+341,378))
        q,w=series[j][i]; px=x+40;py=y+137; r=239
        d.line((px,py,px+r,py),fill=DIM,width=3)
        arm(d,[(px,py),(px+r*math.cos(q),py-r*math.sin(q))],c,9)
        t(d,x+19,y+14,"A: começa subindo" if j==0 else "B: começa descendo",19,c,True)
        t(d,x+19,y+210,f"q = {math.degrees(q):+6.2f}°",23,c,True)
        t(d,x+19,y+244,f"ω = {w:+.3f} rad/s",17,MUTED)
    t(d,24,390,"Mesma posição inicial. Velocidades diferentes mudam a próxima posição.",15,MUTED)
    frames.append(im)
colors=[BG,CARD,WHITE,MUTED,TEAL,GOLD,PINK,DIM]
palette=Image.new("P",(1,1)); palette.putpalette([z for v in colors for z in bytes.fromhex(v[1:])]+[0]*(768-3*len(colors)))
frames=[i.quantize(palette=palette,dither=Image.Dither.NONE) for i in frames]
frames[0].save(OUT/"dois-estados.gif",save_all=True,append_images=frames[1:],duration=[600]+[55]*39+[1300],loop=0,optimize=True)
frames[20].convert("RGB").save(OUT/"quadro.png",optimize=True)
