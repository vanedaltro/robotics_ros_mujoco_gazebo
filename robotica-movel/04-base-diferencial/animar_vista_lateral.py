"""Vista lateral da reta ideal do EP04. Requer Pillow; não roda física."""
from functools import lru_cache
from math import cos, sin, atan2, pi
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

W, H = 1000, 560
BG, INK, MUTED = "#0b1727", "#eef6ff", "#a9bdd3"
BLUE, TEAL, GOLD = "#79a8fe", "#65e6c0", "#ffd074"
S = 1050  # pixels por metro; mesma escala em x e z
R, L, CASTER_X, CASTER_R = .05, .22, .095, .012

@lru_cache
def font(px, bold=False):
    return ImageFont.truetype("DejaVuSans" + ("-Bold" if bold else "") + ".ttf", px)

def arrow(d, a, b, color):
    d.line((a, b), fill=color, width=3)
    t = atan2(b[1]-a[1], b[0]-a[0])
    d.polygon([b, *((b[0]-10*cos(t+k), b[1]-10*sin(t+k)) for k in (-.48,.48))], fill=color)

def frame(t):
    im = Image.new("RGB", (W,H), BG)
    d = ImageDraw.Draw(im)
    def txt(at, s, n=19, color=INK, bold=False, anchor=None):
        d.text(at, s, font=font(n,bold), fill=color, anchor=anchor)
    def disk(x,y,r,fill,stroke=None,width=1):
        d.ellipse((x-r,y-r,x+r,y+r), fill=fill, outline=stroke, width=width)
    txt((36,23), "ROBÓTICA MÓVEL DO ZERO  /  EP. 04", 15, TEAL, True)
    txt((36,52), "Como o carrinho anda, de lado", 40, INK, True)
    txt((38,108), "Modelo ideal em reta  •  uma roda motriz esconde a outra", 21, MUTED)
    d.rounded_rectangle((28,154,972,461), 20, fill="#11233a", outline="#314761", width=2)
    g = 380
    x0 = 288
    axle = x0 + S*.10*t
    ay = g-S*R
    caster = axle + S*CASTER_X
    r = S*CASTER_R
    x1,x2 = axle-S*L/2,axle+S*L/2
    bodytop = ay-S*.052
    bodybottom = ay-S*.008
    for pos in range(78,935,53):
        d.line((pos,212,pos,g-1),fill="#1b314b",width=1)
        d.line((pos,g+1,pos-10,g+11),fill="#425973",width=2)
    d.line((57,g,941,g),fill="#768ea7",width=3)
    d.line((x0,g+18,x0,g+45),fill="#758da5",width=2)
    d.line((axle,g+18,axle,g+45),fill=TEAL,width=2)
    if t > .05:
        arrow(d,(x0,g+27),(axle,g+27),TEAL)
    txt((max(axle,x0+20)+13,g+28), f"{10*t:.1f} cm".replace(".",","), 19, TEAL, True, "lm")
    d.rounded_rectangle((x1,bodytop,x2,bodybottom),8,fill="#3561a2",outline=BLUE,width=3)
    d.rounded_rectangle((caster-8,bodybottom-2,caster+8,g-2*r+4),4,fill="#92703c")
    disk(caster,g-r,r,"#88532f",GOLD,3)
    disk(axle,ay,S*R,"#17273c",BLUE,4)
    disk(axle,ay,S*R-9,"#243f60","#43638a",2)
    for j in range(6):
        a = 2*t + j*pi/3
        d.line((axle+10*cos(a),ay+10*sin(a),axle+36*cos(a),ay+36*sin(a)),fill="#688bb4",width=5)
    a = 2*t - pi/2
    disk(axle+41*cos(a),ay+41*sin(a),5,TEAL)
    disk(axle,ay,9,"#bdd9ff")
    disk(axle,g,4,TEAL)
    disk(caster,g,4,GOLD)
    d.line((x1,bodytop-6,x1,bodytop-27),fill=BLUE,width=2)
    d.line((x2,bodytop-6,x2,bodytop-27),fill=BLUE,width=2)
    d.line((x1,bodytop-18,x2,bodytop-18),fill=BLUE,width=2)
    txt((axle,bodytop-32),"chassi: 22 cm",18,BLUE,True,"ms")
    arrow(d,(x2+24,bodytop+5),(x2+104,bodytop+5), BLUE)
    txt((x2+24,bodytop-6),"+x  frente",17,BLUE,True,"ls")
    xdim=axle-66
    d.line((xdim,ay,xdim,g-1),fill=TEAL,width=2)
    d.line((xdim-6,ay,axle-53,ay),fill=TEAL,width=2)
    d.line((xdim-6,g,xdim+7,g),fill=TEAL,width=2)
    txt((xdim-10,(ay+g)/2),"r = 5 cm",18,TEAL,True,"rm")
    d.line((caster+8,g-r,caster+39,g-r-27,caster+54,g-r-27),fill=GOLD,width=2)
    txt((caster+61,g-r-27),"rodízio passivo",17,GOLD,True,"lm")
    arrow(d,(79,g-8),(79,g-105), MUTED)
    txt((79,g-123),"+z",16,MUTED,True,"mm")
    txt((39,479),"RODAS  +2 / +2 rad/s",21,INK,True)
    txt((367,479),"VELOCIDADE  10 cm/s",21,INK,True)
    txt((724,479),f"TEMPO  {t:.1f} / 3 s".replace(".",","),21,INK,True)
    txt((40,522),"Esquema lateral em escala no plano x–z. Bitola de 30 cm visível na vista de cima.",16,MUTED)
    return im

def main():
    out = Path(__file__).resolve().parents[1] / "artigos" / "assets"
    out.mkdir(parents=True, exist_ok=True)
    frames = [frame(i/10) for i in range(31)]
    frames[-1].save(out / "ep04-vista-lateral.png")
    palette = frames[-1].quantize(colors=96)
    indexed = [im.quantize(palette=palette,dither=Image.Dither.NONE) for im in frames]
    indexed[0].save(out / "ep04-vista-lateral.gif", save_all=True,
                    append_images=indexed[1:], duration=[100]*30+[950],
                    optimize=True, loop=0)

if __name__ == "__main__":
    main()
