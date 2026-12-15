from pathlib import Path
import json
import math
from PIL import Image, ImageDraw, ImageFont
from benchmark import PID,MPC,cases,rollout

ROOT=Path(__file__).resolve().parent
DEST=ROOT/"figuras"
DEST.mkdir(exist_ok=True)
BG="#0d1930"; PANEL="#172941"; WHITE="#f2f6fc"; MUTED="#b5c8db"
BLUE="#68d7ff"; GOLD="#ffd572"; GREEN="#78e9b5"
def f(s,bold=False):
    return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf",s)
def fig(title,sub):
    im=Image.new("RGB",(960,540),BG)
    d=ImageDraw.Draw(im)
    d.text((40,32),"ROBÓTICA DO ZERO   /   15",font=f(20,True),fill=BLUE)
    d.text((40,71),title,font=f(37,True),fill=WHITE)
    d.text((42,130),sub,font=f(19),fill=MUTED)
    return im,d
def box(d,x,y,w,h):
    d.rounded_rectangle((x,y,x+w,y+h),18,fill=PANEL)
def draw_arm(d,x,y,a,target,length,color):
    d.line((x-25,y,x+length+25,y),fill="#526783",width=2)
    for v,c,w in [(target,"#9597b1",3),(a,color,11)]:
        xx=x+length*math.cos(v); yy=y-length*math.sin(v)
        d.line((x,y,xx,yy),fill=c,width=w)
        d.ellipse((xx-6,yy-6,xx+6,yy+6),fill=c)
    d.ellipse((x-10,y-10,x+10,y+10),fill=WHITE)
def named(d,x,y,t,v,c):
    d.text((x,y),t,font=f(19),fill=MUTED)
    d.text((x,y+29),v,font=f(27,True),fill=c)

im,d=fig("Do controle ao RL","O mesmo braço, agora como um ambiente Gymnasium.")
box(d,40,191,500,290);box(d,566,191,354,290)
draw_arm(d,135,358,.48,.17,245,BLUE)
d.text((86,393),"ombro",font=f(20),fill=MUTED)
for i,(t,c) in enumerate([("01   Observar",BLUE),("02   Escolher torque",GOLD),("03   Medir o resultado",GREEN)]):
    d.text((590,240+68*i),t,font=f(24,True),fill=c)
im.resize((1280,720),Image.Resampling.LANCZOS).save(DEST/"capa.png")

im,d=fig("Uma decisão a cada 10 ms","A política decide; o ambiente avança a física e mede a consequência.")
for i,(label,l1,l2,col) in enumerate([
    ("01 · Observação","q, velocidade, alvo","tempo e permanência",BLUE),
    ("02 · Ação","comando a em [−1, +1]","torque = 0,60 × a",GOLD),
    ("03 · Resposta","nova posição e velocidade","recompensa e fim",GREEN)]):
    x=38+302*i
    box(d,x,210,274,158)
    d.text((x+15,230),label,font=f(22,True),fill=col)
    d.text((x+15,285),l1,font=f(17),fill=WHITE)
    d.text((x+15,316),l2,font=f(17),fill=MUTED)
    if i<2:
        d.text((x+277,266),"→",font=f(25,True),fill=WHITE)
d.text((42,413),"Fim da tarefa: manteve a posição ou saiu da faixa.",font=f(21),fill=WHITE)
d.text((42,451),"Corte de coleta: esgotou o orçamento do episódio.",font=f(21),fill=MUTED)
im.save(DEST/"ciclo.png")

s=json.loads((ROOT/"resumo.json").read_text())
im,d=fig("Atingir o alvo é só metade","48 cenários reservados · mesmo braço · mesmas perturbações")
for i,(n,c) in enumerate([("PID",BLUE),("MPC",GOLD)]):
    x=40+444*i
    z=s[n]
    box(d,x,188,435,290)
    d.text((x+20,210),n,font=f(26,True),fill=c)
    named(d,x+20,263,"Sucessos",f'{z["sucesso"]}/48',c)
    named(d,x+215,263,"RMSE angular",f'{z["rmse_deg"]:.2f}°'.replace(".",","),WHITE)
    named(d,x+20,374,"Esforço ∫τ²dt",f'{z["effort"]:.3f}'.replace(".",","),WHITE)
    named(d,x+215,374,"P95 da decisão",f'{z["p95_us"]:.0f} µs',WHITE)
im.save(DEST/"resultados.png")

case=cases()[0]
traces=[rollout(case,cls)[2] for cls in (PID,MPC)]
frames=[]
for k in range(0,201,5):
    im,d=fig("Mesma tarefa, dois controles",f"MuJoCo  ·  t = {k/100:.2f} s".replace(".",","))
    for i,(name,c,trace) in enumerate(zip(("PID","MPC"),(BLUE,GOLD),traces)):
        x=40+444*i
        t,q,w,u,r,dwell,ok=trace[min(k,len(trace)-1)]
        box(d,x,172,429,321)
        d.text((x+22,193),name,font=f(27,True),fill=c)
        draw_arm(d,x+75,323,q,case.target,175,c)
        d.text((x+22,373),f"Erro: {math.degrees(q-case.target):+.1f}°",font=f(21),fill=WHITE)
        d.text((x+22,409),f"Na faixa: {round(15*dwell)}/15 passos",font=f(19),fill=MUTED)
        st="SUCESSO" if ok else "TEMPO ESGOTADO" if k>=len(trace)-1 else "EM CURSO"
        d.text((x+22,448),st,font=f(17,True),fill=GREEN if ok else c)
    frames.append(im.convert("P",palette=Image.Palette.ADAPTIVE,colors=64))
frames[0].save(DEST/"comparar.gif",save_all=True,append_images=frames[1:],
               duration=[100]*(len(frames)-1)+[1800],loop=0,optimize=True)
