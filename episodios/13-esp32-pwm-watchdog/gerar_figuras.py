"""Ilustrações da bancada e animação a partir de replay.trace()."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from replay import PWM, trace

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

im,d=canvas("ROBÓTICA DO ZERO  /  BLOCO 3 · EP. 13","Do simulador ao ESP32","O mesmo controle, dois destinos diferentes para a saída.")
blocks=[("1  Medição","q, ω e seq","estado do ombro"),
        ("2  Controle","PD + gravidade","limite de ±0,60 N·m"),
        ("3  Watchdog","idade ≥ 80 ms","zera a saída do demo"),
        ("4  LEDC","PWM de 10 bits","só um LED no GPIO 18")]
for i,(a,b,c) in enumerate(blocks):
    x=42+i*224
    rr(d,(x,186,x+200,331),CARD)
    txt(d,x+14,203,a,21,WHITE,True);txt(d,x+14,245,b,17,TEAL);txt(d,x+14,282,c,15,SOFT)
    if i<3: arrow(d,x+204,257,x+221,257)
rr(d,(42,368,918,466),"#203449")
txt(d,61,382,"No MuJoCo",21,BLUE,True)
txt(d,238,383,"Torque assinado  →  motor simulado  →  nova posição",19)
txt(d,61,428,"Na bancada",21,YEL,True)
txt(d,238,429,"Magnitude  →  duty  →  brilho. Nenhum motor ligado.",19)
txt(d,42,493,"O relógio monotônico do ESP32 mede a idade da última amostra aceita.",17,SOFT)
im.save(ROOT/"fluxo.png")

im,d=canvas("BANCADA  /  PWM SEM MOTOR","De 0,189245 N·m a 323","Conta manual com q = 0,10 rad e ω = 0,20 rad/s.")
rr(d,(42,179,918,294),CARD)
txt(d,62,195,"τ = −2,2q − 0,15ω + 0,44145 cos(q)",29,WHITE,True)
txt(d,62,248,"−0,22000 − 0,03000 + 0,43924 ≈ 0,189245 N·m",23,TEAL)
rr(d,(42,322,918,443),CARD)
txt(d,62,339,"duty = arred(1023 × |τ| / 0,60)",28,WHITE,True)
txt(d,62,396,"323 de 1024 ticks  →  aproximadamente 31,5%",22,YEL)
txt(d,42,484,"O módulo apaga o sinal: PWM aqui indica magnitude, não direção nem torque real.",17,SOFT)
im.save(ROOT/"conta.png")

rows=list(trace())
def frame(idx):
    t,ev,seq,state,torque,duty=rows[idx]
    age=t-max((r[0] for r in rows[:idx+1] if r[1]=="aceito"), default=t) if seq else None
    im,d=canvas("REPLAY  /  TEMPO LÓGICO, NÃO MEDIDO EM PLACA","Quando a amostra vence","O LED apaga se a última amostra válida tem 80 ms ou mais.")
    color={"espera":BLUE,"ativo":TEAL,"vencido":RED}[state]
    rr(d,(42,169,918,269),CARD)
    values=[("tempo",f"{t} ms"),("idade",f"{age} ms" if age is not None else "—"),
            ("modo",state),("PWM",f"{duty} / 1023")]
    for j,(a,b) in enumerate(values):
        x=53+j*207
        txt(d,x,182,a,16,SOFT);txt(d,x,212,b,23,color if j==2 else WHITE,True)
    d.ellipse((857,200,888,231),fill=tuple(int(k+(m-k)*duty/PWM) for k,m in zip((37,48,52),(255,221,114))),outline=YEL,width=2)
    x0,x1,y0,y1=73,892,445,319
    def px(k): return x0+int((x1-x0)*k/420)
    def py(k): return y0-int((y0-y1)*k/1023)
    for lo,hi in [(180,260),(370,420)]:
        d.rectangle((px(lo),y1,px(hi),y0),fill="#392538")
    for tt in range(0,421,60):
        d.line((px(tt),y0,px(tt),y1),fill=CARD,width=2)
        txt(d,px(tt),y0+11,str(tt),14,SOFT,anchor="mt")
    txt(d,43,291,"duty (0–1023)",16,SOFT)
    for j in range(1,idx+1):
        prev,cur=rows[j-1],rows[j]; x=px(cur[0]); y=py(prev[-1])
        d.line((px(prev[0]),y,x,y),fill=YEL,width=4)
        d.line((x,y,x,py(cur[-1])),fill=YEL,width=4)
    x,y=px(t),py(duty)
    d.ellipse((x-5,y-5,x+5,y+5),fill=WHITE)
    txt(d,42,491,"100 ms: última válida antes da pausa  ·  180 ms: apaga  ·  260 ms: recupera",17,SOFT)
    return im

frames=[frame(i) for i in range(len(rows))]
frames[23].save(ROOT/"watchdog-quadro.png")
palette=frames[-1].quantize(colors=96)
animated=[im.quantize(palette=palette,dither=Image.Dither.NONE) for im in frames]
animated[0].save(ROOT/"watchdog.gif",save_all=True,append_images=animated[1:],duration=[135]*42+[1100],loop=0,optimize=False)
