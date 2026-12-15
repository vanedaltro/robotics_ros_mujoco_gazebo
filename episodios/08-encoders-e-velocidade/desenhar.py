"""Recria PNG e GIF. Requer Pillow e fonte DejaVu ou o fallback do sistema."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from math import sin, cos, radians

assets = Path(__file__).parent / "assets"
assets.mkdir(exist_ok=True)
def font(sz, bold=False):
    try:
        return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf", sz)
    except OSError:
        return ImageFont.load_default(size=sz)
F, S, T, B = font(24), font(20), font(40, True), font(24,True)
bg, fg, muted, teal, amber, pink = "#101c35","#f4f6ff","#b5c5df","#5eead4","#fcd38b","#fda4af"
def frame(title, desc):
    im = Image.new("RGB",(1000,545),bg)
    d=ImageDraw.Draw(im)
    d.text((38,24),"ROBÓTICA DO ZERO   /   BLOCO 2   /   EP. 08",font=S,fill=teal)
    d.text((36,58),title,font=T,fill=fg)
    d.text((38,120),desc,font=S,fill=muted)
    return im,d
def card(d,xy):
    d.rounded_rectangle(xy, radius=18, fill="#162746", outline="#314367",width=2)
def label(d,pos,s,color=fg,f=F):
    d.text(pos,s,font=f,fill=color)
im,d=frame("Quando 4095 vira 0","O contador dá a volta. A junta não deu marcha a ré.")
card(d,(38,175,962,350))
seq=[4093,4094,4095,0,1,2,3]
for i,c in enumerate(seq):
    x=106+128*i
    d.ellipse((x-36,235,x+36,307),outline=teal if c in (4095,2) else "#52678b",width=3)
    d.text((x,271),str(c),font=B,fill=teal if c in (4095,2) else fg,anchor="mm")
    if i<6: d.line((x+38,271,x+88,271), fill=amber,width=3);d.polygon([(x+88,271),(x+79,266),(x+79,276)],fill=amber)
label(d,(355,187),"passagem pelo zero",amber,S)
label(d,(42,378),"10 ms → 20 ms   |   4095 → 0 → 1 → 2 = +3 contagens",teal,B)
label(d,(42,426),"Δθ = 3 × (360° / 4096) = 0,26367°",fg,B)
label(d,(42,472),"Velocidade = 0,26367° / 0,010 s = 26,37°/s",amber,B)
im.save(assets/"encoder-volta.png")

counts=[4092,4095,2,6,9,13]
inc=[None,3,3,4,3,4]
frames=[]
for fidx in range(48):
    i=min(fidx//7,5)
    im,d=frame("O braço passa pelo zero","Encoder virtual de 12 bits • referência constante de +30°/s")
    card(d,(36,162,466,468))
    card(d,(490,162,964,468))
    # Pequena janela de ângulo: desenho ao redor de +x ampliado à direita.
    d.line((69,350,419,350),fill="#576989",width=2)
    label(d,(72,186),"Junta do ombro",teal,B)
    label(d,(76,420),"Movimento ampliado no desenho.",muted,S)
    rt=(min(fidx/7,5)*.3-0.3427734375)*30
    x1,y1=110+184*cos(radians(rt)),350-184*sin(radians(rt))
    x2,y2=x1+105*cos(radians(32+rt)),y1-105*sin(radians(32+rt))
    d.line((110,350,x1,y1),fill=teal,width=12);d.line((x1,y1,x2,y2),fill=amber,width=10)
    for x,y in [(110,350),(x1,y1),(x2,y2)]:d.ellipse((x-7,y-7,x+7,y+7),fill=fg)
    label(d,(518,183),f"t = {10*i:02d} ms     contagem = {counts[i]:04d}",teal,B)
    if i:
        raw=counts[i]-counts[i-1]
        label(d,(518,238),f"Δ bruto: {raw:+d}   |   Δ circular: {inc[i]:+d}",pink if raw<0 else fg)
        label(d,(518,292),f"Δt real = 10 ms",fg)
        label(d,(518,346),f"ω estimada = {inc[i]*360/4096/.01:.2f}°/s".replace(".",","),amber,B)
        if i==2: label(d,(518,406),"O contador voltou a zero.",pink,S)
    else:
        label(d,(518,254),"Ainda falta uma segunda leitura.",muted,S)
    label(d,(42,494),"Mesma velocidade real, estimativas diferentes: cada contagem é um degrau.",muted,S)
    frames.append(im)
frames[0].save(assets/"braco-encoder.gif",save_all=True,append_images=frames[1:],duration=105,loop=0,optimize=True)
