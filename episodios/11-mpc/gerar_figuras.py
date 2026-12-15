"""Desenha a partir dos estados calculados pelo MPC e dos traços do lab."""
from pathlib import Path
from math import cos,sin,radians
from PIL import Image, ImageDraw, ImageFont
from mpc import hand, local, PID, MPC, rollout, degrees

DIR=Path(__file__).with_name("figuras")
DIR.mkdir(exist_ok=True)
BG="#0b1626"; CARD="#13243a"; WHITE="#eff6ff"; MUTED="#a6bdce"
TEAL="#5be5d1"; GOLD="#ffc474"; PINK="#fd9dbb"; GRID="#38516a"
F=Path("/usr/share/fonts/truetype/dejavu")
def font(n,b=False): return ImageFont.truetype(str(F/("DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf")),n)
def txt(d,x,y,s,n=17,c=WHITE,b=False):d.text((x,y),s,font=font(n,b),fill=c)
def card(d,coords):d.rounded_rectangle(coords,18,fill=CARD,outline=GRID,width=2)
def image(w,h):
    im=Image.new("RGB",(w,h),BG)
    return im,ImageDraw.Draw(im)
def dot(d,x,y,c,r=5): d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def heading(d,title,sub):
    txt(d,30,18,"ROBÓTICA DO ZERO   /   EP. 11   /   BLOCO 2",17,TEAL,True)
    txt(d,30,46,title,38,WHITE,True)
    txt(d,31,102,sub,18,MUTED)
def save(im,name): im.save(DIR/name,optimize=True)

im,d=image(1000,444)
heading(d,"MPC: prever, aplicar, medir de novo","Quatro passos para o braço respeitar o planejamento sem ficar preso ao plano anterior")
nodes=[("01","Medir","Ângulo q e velocidade ω",TEAL),("02","Prever","Simular torques candidatos",GOLD),("03","Aplicar","Só o primeiro comando",PINK),("04","Medir de novo","Recalcular com o novo estado",TEAL)]
for i,(n,tt,sub,c) in enumerate(nodes):
    x=30+i*239
    card(d,(x,158,x+222,327))
    txt(d,x+15,174,n,19,c,True);txt(d,x+15,210,tt,22,WHITE,True)
    txt(d,x+15,259,sub,13,MUTED,False)
    if i<3: txt(d,x+224,225,"›",22,MUTED,True)
d.line((859,343,859,367,142,367,142,341),fill=TEAL,width=3)
d.polygon([(142,336),(135,348),(149,348)],fill=TEAL)
txt(d,322,386,"O plano antigo não vira uma fila de comandos.",20,WHITE,True)
save(im,"capa.png")

a=hand()[0]; b=hand(a[3],.1)[0]
q1,q2=degrees(a[3]),degrees(a[4]); coast=degrees(local(a[3],.15*.04/.009,0,.04)[0])
im,d=image(1000,507)
heading(d,"O primeiro plano, feito à mão","Do zero até 1,5°: horizonte de 80 ms, dois passos de 40 ms")
card(d,(30,153,968,451))
columns=(52,365,535,700,825)
for x,s in zip(columns,("Candidato","Após 40 ms","Após 80 ms","Custo","Decisão")): txt(d,x,176,s,17,TEAL,True)
rows=[("Acelerar, depois frear",f"{q1:.3f}°".replace(".",","),f"{q2:.3f}°".replace(".",","),"0,121","Escolhido",TEAL),
      ("Acelerar, depois manter",f"{q1:.3f}°".replace(".",","),f"{coast:.3f}°".replace(".",","),"—","Passa 2°",PINK),
      ("Só sustentar a gravidade","0,000°","0,000°","4,500","Viável",WHITE),
      ("Pedir +0,18 N·m extra","—","—","—","Passa 0,60",PINK)]
for j, row in enumerate(rows):
    y=224+j*53
    d.line((49,y-13,943,y-13),fill=GRID,width=1)
    for x,s in zip(columns,row[:-1]):txt(d,x,y,s,17,row[-1])
txt(d,31,470,"Torque real do primeiro comando: 0,44145 + 0,15 = 0,59145 N·m",20,GOLD,True)
save(im,"conta-a-mao.png")

im,d=image(1000,545)
heading(d,"PID e MPC com o mesmo impulso","Limite didático: ±2°     |     Alvo: 1,5°     |     Impulso: +0,8 rad/s em 300 ms")
card(d,(30,148,969,511))
x0,x1,y0,y1=116,934,324,464
def pos(k,q):return(x0+(x1-x0)*k/100,y1-(q+1.2)*(y1-192)/4.5)
for q in [-1,0,1,1.5,2,3]:
    _,y=pos(0,q);d.line((x0,y,x1,y),fill=GOLD if q==2 else GRID,width=2 if q==2 else 1)
    txt(d,62,y-10,f"{q:g}°",15,GOLD if q==2 else MUTED)
for j in range(6):
    x,y=pos(j*20,-1.2);txt(d,int(x)-16,474,f"{200*j}",14,MUTED)
x,y=pos(30,3.1);d.line((x,190,x,463),fill=GRID,width=2)
for cls,c,label,tx in [(PID,PINK,"PID + compensação",128),(MPC,TEAL,"MPC",403)]:
    rows=rollout(cls(),.8)
    pts=[pos(0,-1)]+[pos(i,degrees(row[0])) for i,row in enumerate(rows,1)]
    d.line(pts,fill=c,width=4)
    txt(d,tx,164,label,16,c,True)
txt(d,810,474,"tempo (ms)",14,MUTED)
save(im,"comparativo.png")

frames=[]
for k in range(45):
    im,d=image(800,430)
    txt(d,21,16,"MPC: O PLANO MUDA QUANDO A MEDIÇÃO MUDA",25,WHITE,True)
    phase=0 if k<13 else 1 if k<26 else 2
    phase_title=["1  PLANEJAR","2  APLICAR SÓ O PRIMEIRO","3  MEDIR E REPLANEJAR"][phase]
    txt(d,22,54,phase_title,20,TEAL,True)
    card(d,(21,97,401,397));card(d,(415,97,778,397))
    progress=max(0.,min(1.,(k-13)/12))
    q=q1*progress
    # Amplia apenas a escala angular visual para tornar o pequeno movimento legível.
    ang=radians(q*7)
    xx,yy=61,295; xt=xx+284*cos(ang); yt=yy-284*sin(ang)
    d.line((xx,yy,347,yy),fill=GRID,width=3);d.line((xx,yy,xt,yt),fill=TEAL,width=11)
    dot(d,xx,yy,MUTED,9);dot(d,xt,yt,TEAL,8)
    txt(d,42,122,f"q = {q:.3f}°".replace(".",","),26,WHITE,True)
    txt(d,43,356,"Ângulo ampliado no desenho",14,MUTED)
    if phase==0: lines=[("Plano escolhido",TEAL),("Acelerar → frear",WHITE),("0,59145 → 0,29145 N·m",GOLD),("Só o primeiro torque vai ao motor.",MUTED)]
    elif phase==1: lines=[("Aplicando 0,59145 N·m",TEAL),("O segundo comando espera.",WHITE),("ω prevista: 0,667 rad/s",GOLD),("A nova leitura pode mudar o plano.",MUTED)]
    else: lines=[("Perturbação simulada",PINK),("ω medida: 0,100 rad/s",WHITE),("Novo torque: 0,44145 N·m",TEAL),("O freio previsto foi descartado.",MUTED)]
    for j,(label,c) in enumerate(lines):txt(d,436,122+56*j,label,17,c,True)
    frames.append(im)
colors=[BG,CARD,WHITE,MUTED,TEAL,GOLD,PINK,GRID]
pal=Image.new("P",(1,1));pal.putpalette([i for c in colors for i in bytes.fromhex(c[1:])]+[0]*(768-len(colors)*3))
frames=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
frames[0].save(DIR/"replanejar.gif",save_all=True,append_images=frames[1:],duration=[400]+[85]*43+[1300],loop=0,optimize=True)
frames[32].convert("RGB").save("/tmp/mpc-quadro.png")
