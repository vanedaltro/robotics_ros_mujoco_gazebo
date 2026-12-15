"""Ilustrações da bancada e animação a partir de replay.trace()."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from sim import read_cases, run, metrics, summary, eval_cases
from math import cos, sin, degrees
from dataclasses import replace

ROOT=Path(__file__).with_name("figuras")
ROOT.mkdir(exist_ok=True)
W,H=960,540
BG, CARD, WHITE, SOFT = "#0d1826","#172a3d","#f2f6fc","#a5bacf"
TEAL, YEL, RED, BLUE = "#55ebc5","#ffdb83","#ff8484","#83b3ff"
FONT=Path("/usr/share/fonts/truetype/dejavu")
def txt(d,x,y,s,n=22,c=WHITE,b=False,anchor=None):
    f=ImageFont.truetype(str(FONT/("DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf")),n)
    d.text((x,y),s,font=f,fill=c,anchor=anchor)
def rr(d,box,c,r=16):
    d.rounded_rectangle(box,r,fill=c)
def canvas(tag,title,sub):
    im=Image.new("RGB",(W,H),BG); d=ImageDraw.Draw(im)
    txt(d,42,27,tag,16,TEAL,True)
    txt(d,42,59,title,38,WHITE,True)
    txt(d,43,117,sub,19,SOFT)
    return im,d
def arrow(d,x,y,X,Y,c=TEAL):
    d.line((x,y,X,Y),fill=c,width=4)
    d.polygon([(X,Y),(X-10,Y-6),(X-10,Y+6)],fill=c)

im,d=canvas("ROBÓTICA DO ZERO  /  BLOCO 3 · EP. 14","Sim-to-Real, sem pular a bancada","A transferência só é demonstrada quando o robô real é medido.")
blocks=[("1  Medir","massa, atraso","atrito, alimentação"),
        ("2  Modelar","cenário nominal","e variações plausíveis"),
        ("3  Validar","casos reservados","e limites físicos"),
        ("4  Transferir","bancada instrumentada","depois o robô real")]
for i,(a,b,c) in enumerate(blocks):
    x=42+i*224; rr(d,(x,196,x+200,348),CARD)
    txt(d,x+14,212,a,21,WHITE,True);txt(d,x+14,259,b,16,TEAL);txt(d,x+14,293,c,15,SOFT)
    if i<3: arrow(d,x+203,276,x+221,276)
rr(d,(42,381,918,473),"#203449")
txt(d,61,397,"Este episódio para no passo 3",22,YEL,True)
txt(d,61,434,"Modelo portátil e MuJoCo. Nenhum resultado medido no robô físico.",18,SOFT)
im.save(ROOT/"caminho.png")

s=summary(eval_cases())
im,d=canvas("RESULTADOS  /  MODELO PORTÁTIL","Melhor em média não é infalível","RMSE angular médio por execução, em graus. Menor é melhor.")
for j,(key,label) in enumerate([("nominal","Nominal · 24"),("reservado","Reservado · 64"),("stress","Stress · 24")]):
    y=171+j*94
    txt(d,43,y,label,18,WHITE,True)
    for i,(name,color) in enumerate([("nominal",BLUE),("randomizado",TEAL)]):
        v=s[key][name]["rmse_deg"]; xx=213+int(600*v/65); yy=y+26*i
        rr(d,(213,yy,xx,yy+19),color,6)
        txt(d,xx+8,yy-3,f"{v:.2f}°".replace(".",","),15,WHITE)
txt(d,43,458,"Azul: ajuste nominal   •   Verde: ajuste com randomização da dinâmica",18,SOFT)
txt(d,43,495,"No teste reservado: 37/64 sucessos cada. Stress extremo: 0/24 para ambos.",17,YEL,True)
im.save(ROOT/"resultados.png")

cases=[(g,i,c,w,p) for g,i,c,w,p in read_cases() if (g,i,c) in
       {("nominal","4","nominal"),("reservado","4","nominal"),("reservado","4","randomizado")}]
q0=cases[1][3].q0
arms=[(run(p,world),world) for g,i,c,w,p in cases for world in [replace(w,q0=q0) if g=="nominal" else w]]
def frame(k):
    t=arms[0][0][k][0]
    im,d=canvas("ANIMAÇÃO  /  APENAS SIMULAÇÃO","O mesmo braço em dois mundos","Caso reservado nº 4 — as duas versões da direita recebem a mesma perturbação.")
    labels=[("Ajuste nominal","planta ideal",BLUE),("Ajuste nominal","planta perturbada",YEL),
            ("Ajuste randomizado","mesma planta perturbada",TEAL)]
    for j,((rows,w),(label,subtitle,color)) in enumerate(zip(arms,labels)):
        x=42+j*295; ox,oy=x+55,293
        rr(d,(x,158,x+274,444),CARD)
        txt(d,x+13,176,label,20,color,True);txt(d,x+13,210,subtitle,15,SOFT)
        _,q,vel,meas,r,u=rows[k]
        d.line((ox,oy,ox+127,oy),width=2,fill="#37516b")
        d.line((ox,oy,ox+109*cos(r),oy-109*sin(r)),width=2,fill=SOFT)
        X,Y=ox+112*cos(q),oy-112*sin(q)
        d.line((ox,oy,X,Y),width=11,fill=color)
        d.ellipse((ox-7,oy-7,ox+7,oy+7),fill=WHITE)
        d.ellipse((X-8,Y-8,X+8,Y+8),fill=color)
        txt(d,x+13,381,f"q = {degrees(q):+.1f}°   τ = {u:+.2f} N·m",16,WHITE)
        txt(d,x+13,414,"SATURADO" if abs(u)>=.6-1e-12 else "dentro do limite",14,YEL if abs(u)>=.6-1e-12 else SOFT,True)
    txt(d,42,469,f"t = {t:.2f} s    alvo = {degrees(arms[0][0][k][4]):+.1f}°    cinza fino = alvo",18,WHITE,True)
    txt(d,42,502,"Exemplo de trajetória, não uma filmagem. A comparação completa usa 64 casos.",16,SOFT)
    return im
frames=[frame(k) for k in range(0,220,5)]
frames[29].save(ROOT/"quadro.png")
palette=frames[-1].quantize(colors=112)
ims=[i.quantize(palette=palette,dither=Image.Dither.NONE) for i in frames]
ims[0].save(ROOT/"sim-to-real.gif",save_all=True,append_images=ims[1:],duration=[145]*(len(ims)-1)+[900],loop=0,optimize=False)
