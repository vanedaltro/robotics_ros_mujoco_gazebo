"""Alvo radial e triângulo animados; usa o mesmo IK do laboratório."""
import math
from PIL import Image
from gerar_visuais import (tela, dot, num, OUT, L1, L2, inversa,
                           PANEL, GRID, FG, MUTED, BLUE, PURPLE, AMBER, GREEN, RED)

ANGULO = math.radians(24)


def quadro(cm):
    r=cm/100
    alvo=(r*math.cos(ANGULO),r*math.sin(ANGULO))
    ans=inversa(*alvo)
    c2=(r*r-L1*L1-L2*L2)/(2*L1*L2)
    espera=0 if cm<10 or cm>50 else (1 if cm in (10,50) else 2)
    assert len(ans)==espera, (cm,ans)
    status = {0:"0 poses",1:"1 pose",2:"2 poses"}[len(ans)]
    cor = {0:RED,1:AMBER,2:GREEN}[len(ans)]
    detalhe=("Perto demais · r < 10 cm" if cm<10 else
             "Borda interna · braço dobrado" if cm==10 else
             "Anel alcançável · duas dobras possíveis" if cm<50 else
             "Borda externa · braço esticado" if cm==50 else
             "Longe demais · r > 50 cm")
    im,d,t=tela("O triângulo e o alcance",f"Distância da base ao alvo: {num(cm,1)} cm")
    for box in [(34,153,552,521),(571,153,1086,521)]:
        d.rounded_rectangle(box,16,fill=PANEL)
    t(53,172,"Base → cotovelo → alvo",23,FG,True)
    t(590,172,"Mapa do alcance",23,FG,True)

    ox,oy,esc=90,412,755
    def p(pt):return ox+esc*pt[0],oy-esc*pt[1]
    O=p((0,0)); P=p(alvo)
    for x in range(0,61,10):
        px=p((x/100,0))[0]
        d.line((px,224,px,478),fill=GRID,width=1)
    for y in range(-7,26,5):
        py=p((0,y/100))[1]
        d.line((ox-15,py,510,py),fill=GRID,width=1)
    d.line((O,(506,O[1])),fill=MUTED,width=2)

    if ans:
        q1,q2=ans[0]
        E=p((L1*math.cos(q1),L1*math.sin(q1)))
        beta=180-abs(math.degrees(q2))
        if len(ans)==2:
            d.polygon([O,E,P],fill="#223956")
            q1b,_=ans[1]
            E2=p((L1*math.cos(q1b),L1*math.sin(q1b)))
            for a,b in [(O,E2),(E2,P)]:
                for j in range(0,12,2):
                    interp=lambda k:tuple(a[i]+k/12*(b[i]-a[i]) for i in range(2))
                    d.line((interp(j),interp(j+1)),fill=PURPLE,width=3)
        d.line((O,P),fill=AMBER,width=3)
        d.line((O,E),fill=BLUE,width=8)
        # Na borda interna os elos se sobrepõem; o traço menor preserva as duas cores.
        d.line((E,P),fill=GREEN,width=4 if cm==10 else 7)
        dot(d,E,7,PURPLE)
        if len(ans)==2:
            ang1=math.degrees(math.atan2(O[1]-E[1],O[0]-E[0]))%360
            ang2=math.degrees(math.atan2(P[1]-E[1],P[0]-E[0]))%360
            if (ang2-ang1)%360>180: ang1,ang2=ang2,ang1
            d.arc((E[0]-24,E[1]-24,E[0]+24,E[1]+24),ang1,ang1+(ang2-ang1)%360,fill=PURPLE,width=3)
            t(E[0]+13,E[1]-27,"Cotovelo",16,PURPLE,True)
        t(53,484,f"β = 180° − |q₂| = {num(beta,1)}°",21,FG,True)
    else:
        d.line((O,P),fill=RED,width=3)
        t(53,484,"Não fecha um triângulo com esses três lados.",19,RED,True)
    dot(d,O,7,BLUE)
    dot(d,P,7,cor)
    t(O[0]+7,O[1]+12,"Base",16,BLUE,True)
    t(P[0]+10,P[1]+5 if 10<=cm<=11 else P[1]-25,"Alvo",16,cor,True)
    d.line((329,216,348,216),fill=BLUE,width=6);t(354,206,"30 cm",15,BLUE,True)
    d.line((431,216,450,216),fill=GREEN,width=6);t(457,206,"20 cm",15,GREEN,True)

    center=(815,351); sc=269
    for rr,fill in [(.50,"#294e52"),(.10,PANEL)]:
        h=sc*rr
        d.ellipse((center[0]-h,center[1]-h,center[0]+h,center[1]+h),
                  fill=fill,outline=GREEN,width=2)
    target=(center[0]+alvo[0]*sc,center[1]-alvo[1]*sc)
    d.line((center,target),fill=cor,width=3)
    dot(d,center,4,MUTED);dot(d,target,7,cor)
    t(590,489,"Anel verde: 10 cm ≤ r ≤ 50 cm",20,GREEN,True)

    t(35,547,status,30,cor,True);t(220,550,detalhe,24,FG)
    t(35,590,f"c₂ = (r² − 30² − 20²) / (2 × 30 × 20) = {num(c2,3)}",19,MUTED)
    return im


if __name__=="__main__":
    seq=[6,7,8,9,10,*range(11,50),50,51,52,53,54,55]
    dur=[900 if r in (6,10,50,55) else 150 if r==30 else 110 for r in seq]
    frames=[quadro(r).quantize(colors=64,dither=Image.Dither.NONE) for r in seq]
    frames[0].save(OUT/"triangulo-e-alcance.gif",save_all=True,append_images=frames[1:],
                   loop=0,duration=dur,optimize=True,disposal=1)
