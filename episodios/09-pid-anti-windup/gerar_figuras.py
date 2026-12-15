"""Reproduz capa, diagrama, gráfico e GIF a partir do laboratório analítico."""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from pid import simulate

OUT = Path(__file__).with_name("figuras")
OUT.mkdir(exist_ok=True)
B, CARD, GRID, FG, SOFT, ORANGE, TEAL = "#101a33", "#182746", "#354565", "#f5f8fc", "#bbcde5", "#ffb982", "#58e3cf"
try:
    ImageFont.truetype("DejaVuSans.ttf", 20)
except OSError as exc:
    raise SystemExit("Instale a fonte DejaVu Sans para renderizar as figuras.") from exc


def label(d, x, y, s, size=24, col=FG, bold=False, anchor=None):
    font = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    d.text((x,y), s, font=ImageFont.truetype(font,size), fill=col, anchor=anchor)


def box(d, rect, color=CARD, outline=None, width=2):
    d.rounded_rectangle(rect, radius=16, fill=color, outline=outline, width=width)


def canvas(title, sub, size=(1080,590)):
    im = Image.new("RGB",size,B); d=ImageDraw.Draw(im)
    label(d,42,29,"ROBÓTICA DO ZERO  /  BLOCO 2  /  EPISÓDIO 09",19,TEAL,True)
    label(d,41,62,title,38,FG,True)
    label(d,42,115,sub,22,SOFT)
    return im,d


def arm(d, x, y, angle, color, scale=105):
    d.line((x-13,y,x+scale+24,y),fill=GRID,width=2)
    d.line((x,y+69,x,y-59),fill=GRID,width=2)
    p=(x+scale*math.cos(angle), y-scale*math.sin(angle))
    d.line((x,y,*p),fill=color,width=12)
    d.ellipse((x-9,y-9,x+9,y+9),fill=FG)
    d.ellipse((p[0]-7,p[1]-7,p[0]+7,p[1]+7),fill=color)
    label(d,x+scale+26,y-2,"+x",14,SOFT,anchor="lm")


im,d=canvas("PID quando o motor satura","O mesmo braço, os mesmos ganhos e uma mudança no integrador.",(1080,510))
for x,color,heading,angle,note in [(42,ORANGE,"Só limitar o motor",math.radians(7.53),"Pico: +7,53°"), (555,TEAL,"Limitar + anti-windup",math.radians(3.16),"Pico: +3,16°")]:
    box(d,(x,167,x+483,438),outline=color)
    label(d,x+22,192,heading,27,color,True)
    arm(d,x+137,328,angle,color,165)
    label(d,x+241,394,note,24,color,True,"mm")
label(d,42,461,"Alvo: 0° (horizontal)   •   Motor ideal: ±0,60 N·m   •   Simulação de um elo",20,SOFT)
im.save(OUT/"capa.png")

im,d=canvas("Onde entra o anti-windup?","Deixe o erro acumular só quando ele não agrava a saturação.",(1080,485))
for x,title,sub in [(42,"1. Medir","q e velocidade"),(291,"2. Calcular","P + I + D"),(540,"3. Limitar","±0,60 N·m"),(789,"4. Aplicar","Torque na junta")]:
    box(d,(x,172,x+210,270));label(d,x+14,192,title,21,TEAL,True);label(d,x+14,230,sub,18)
    if x!=789: label(d,x+227,221,"→",24,SOFT,anchor="mm")
box(d,(42,308,999,404),outline=ORANGE)
label(d,63,326,"A decisão do integrador",22,ORANGE,True)
label(d,63,367,"O I proposto empurra ainda mais para fora do limite? Se sim, não acumule.",20)
label(d,42,437,"Se a contribuição puxa de volta para dentro, o integrador pode descarregar.",20,SOFT)
im.save(OUT/"fluxo-pid.png")

runs=[simulate(False),simulate(True)]
T=2.4
def chart(d, bounds, lo, hi, extract, caption, now, ticks, target_region=None):
    x,y,w,h=bounds
    label(d,x,y-34,caption,20,FG,True)
    def coord(t,val): return x+t/T*w,y+(hi-val)/(hi-lo)*h
    if target_region:
        _,top=coord(0,target_region[1]); _,bt=coord(0,target_region[0])
        d.rectangle((x,top,x+w,bt),fill="#20364d")
    for val in ticks:
        _,p=coord(0,val); d.line((x,p,x+w,p),fill=GRID,width=1)
        label(d,x-8,p,f"{val:g}",15,SOFT,anchor="rm")
    for run,c in zip(runs,(ORANGE,TEAL)):
        d.line([coord(r[0],extract(r)) for r in run if r[0]<=T+1e-8],fill=c,width=3)
    if now is not None:
        p,_=coord(now,0); d.line((p,y,p,y+h),fill=FG,width=1)
        for run,c in zip(runs,(ORANGE,TEAL)):
            a,b=coord(now,extract(run[round(now/.01)])); d.ellipse((a-4,b-4,a+4,b+4),fill=c)
    if target_region:
        for t in (0,.6,1.2,1.8,2.4):
            a,_=coord(t,0);label(d,a,y+h+9,f"{t:g}",14,SOFT,anchor="mt")
        label(d,x+w,y+h+30,"tempo (s)",15,SOFT,anchor="rt")


def draw(now=None):
    im,d=canvas("Mesmo braço, duas respostas","Alvo horizontal • Dois PIDs idênticos, exceto pelo anti-windup.",(1080,594))
    box(d,(37,162,658,542))
    chart(d,(105,212,513,128),-31,9,lambda a: math.degrees(a[1]),"Ângulo da junta (°)",now,(-30,-15,0),(-.6,.6))
    chart(d,(105,407,513,100),0,.70,lambda a:a[3],"Torque aplicado (N·m)",now,(0,.30,.60))
    for index,(color,name) in enumerate(((ORANGE,"Sem anti-windup"),(TEAL,"Com anti-windup"))):
        y=162+194*index; box(d,(679,y,1041,y+186),outline=color)
        label(d,699,y+14,name,24,color,True)
        if now is None:
            label(d,699,y+75,["7,53° de ultrapassagem","3,16° de ultrapassagem"][index],23)
            label(d,699,y+117,["1,12 s para acomodar","0,83 s para acomodar"][index],21,SOFT)
        else:
            r=runs[index][round(now/.01)]
            arm(d,726,y+99,r[1],color,113)
            label(d,895,y+74,f"{math.degrees(r[1]):+.2f}°",24,color,True)
            label(d,895,y+110,f"I = {r[5]:.3f}",19,SOFT)
            label(d,895,y+136,"N·m",16,SOFT)
    label(d,42,565,"Faixa em azul no gráfico de ângulo: ±0,60°",18,SOFT)
    if now is not None: label(d,1038,565,f"t = {now:.2f} s",21,FG,True,"rt")
    return im


draw().save(OUT/"resultado.png")
preview = draw(0).resize((820,450),Image.Resampling.NEAREST)
palette = preview.quantize(colors=96)
frames=[draw(k*.05).resize((820,450),Image.Resampling.NEAREST).quantize(palette=palette,dither=Image.Dither.NONE) for k in range(49)]
frames[0].save(OUT/"braco-pid.gif",save_all=True,append_images=frames[1:],
               duration=[68]*48+[650],loop=0,optimize=True)
with Image.open(OUT/"braco-pid.gif") as gif:
    assert gif.n_frames == 49
