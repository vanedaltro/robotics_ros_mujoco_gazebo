"""Figuras do episódio 2. Use Python e Pillow."""
from PIL import Image, ImageDraw, ImageFont

BG='#0c1830'; PANEL='#152744'; GRID='#304866'; INK='#f6f9ff'
DIM='#b5c8e0'; X='#83b9ff'; Y='#d7afff'; P='#ffb57a'; L='#81dec2'
def setup(w,h):
    im=Image.new('RGB',(w,h),BG)
    d=ImageDraw.Draw(im)
    def t(x,y,s,size=22,color=INK,bold=False,mono=False,anchor='lt'):
        f=ImageFont.truetype('DejaVuSansMono.ttf' if mono else 'DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf',size)
        d.text((x,y),s,font=f,fill=color,anchor=anchor)
    return im,d,t
def arr(d,a,b,c,w=4):
    from math import hypot
    ux,uy=(b[0]-a[0]),(b[1]-a[1]);m=hypot(ux,uy);ux/=m;uy/=m
    qx,qy=b[0]-14*ux,b[1]-14*uy
    d.line((a,(qx,qy)),fill=c,width=w)
    d.polygon([b,(qx-6*uy,qy+6*ux),(qx+6*uy,qy-6*ux)],fill=c)
def dot(d,x,y,c,r=8):
    d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def dashes(d,a,b,col):
    x,y=a; xx,yy=b
    for k in range(0,100,10):
        r=k/100;q=min((k+5)/100,1)
        d.line((x+(xx-x)*r,y+(yy-y)*r,x+(xx-x)*q,y+(yy-y)*q),fill=col,width=3)
def matrix(d,t,x,y,vals,dx=100,dy=65,size=32,scheme=(X,Y,P),labels=None):
    w=dx*3
    for c in range(3):
        d.rounded_rectangle((x+c*dx+4,y+4,x+(c+1)*dx-4,y+dy*3-4),14,fill='#213a55')
        if labels:t(x+(c+.5)*dx,y-17,labels[c],19,scheme[c],True,anchor='mb')
    d.line([(x-5,y),(x-17,y),(x-17,y+dy*3),(x-5,y+dy*3)],fill=DIM,width=3)
    d.line([(x+w+5,y),(x+w+17,y),(x+w+17,y+dy*3),(x+w+5,y+dy*3)],fill=DIM,width=3)
    for r in range(3):
        for c in range(3):
            t(x+(c+.5)*dx,y+(r+.5)*dy,vals[r][c],size,scheme[c] if r<2 else DIM,True,anchor='mm')
def frame1():
    im,d,t=setup(1200,730)
    t(43,26,'ROBÓTICA DO ZERO  /  02',21,L,True); t(43,66,'Do braço para as colunas da matriz',40,INK,True)
    d.rounded_rectangle((42,139,553,604),24,fill=PANEL);d.rounded_rectangle((584,139,1158,604),24,fill=PANEL)
    t(64,166,'01 · LEIA O DESENHO',22,L,True);t(607,166,'02 · PREENCHA T(base, ponta)',22,L,True)
    B=(115,506);C=(390,506);E=(390,322)
    arr(d,(88,506),(508,506),DIM,2);arr(d,(115,536),(115,241),DIM,2)
    t(474,477,'x base',17,DIM,True);t(124,240,'y base',17,DIM,True)
    d.line((B,C),fill='#5281bd',width=12);d.line((C,E),fill='#55a88d',width=12)
    dashes(d,(115,322),E,P);t(134,337,'y = 0,20 m',23,P,True)
    t(201,524,'x = 0,30 m',23,P,True)
    # Unit direction arrows are direction-only, not dimensions.
    arr(d,E,(390,236),X,6);t(400,222,'① x local',22,X,True)
    arr(d,E,(299,322),Y,6);t(243,291,'② y local',22,Y,True)
    dot(d,*B,DIM);dot(d,*C,DIM);dot(d,*E,P,11)
    t(86,551,'base',18,DIM);t(366,551,'cotovelo',18,DIM);t(401,335,'③ ponta',21,P,True)
    t(66,578,'Vista de cima: +z sai da tela (⊙).',17,DIM)
    t(606,217,'Cada coluna começa no referencial da ponta',18,DIM)
    t(606,244,'e é escrita nos eixos da base.',18,DIM)
    matrix(d,t,667,305,[['0','−1','0,30'],['1','0','0,20'],['0','0','1']],dx=142,dy=59,labels=['① x local','② y local','③ posição'])
    for y,l in [(334,'x'),(393,'y')]:t(626,y,l,21,INK,True,anchor='mm')
    t(607,499,'① (0; 1) aponta para cima.   ② (−1; 0) aponta à esquerda.',17,INK)
    t(607,531,'③ (0,30; 0,20) m localiza a ponta a partir da base.',18,P,True)
    t(607,566,'Última linha fixa: [0, 0, 1]. Esse 1 não é z.',17,DIM)
    t(43,640,'REGRA GERAL',19,L,True)
    t(43,674,'Coluna 1 = (cos θ; sen θ)    ·    Coluna 2 = (−sen θ; cos θ)    ·    Coluna 3 = (x; y)',22,INK)
    return im
def frame2():
    im,d,t=setup(1200,755)
    t(43,24,'ROBÓTICA DO ZERO  /  02',21,L,True);t(43,63,'O caminho vira uma multiplicação',40,INK,True)
    d.rounded_rectangle((43,128,1157,333),24,fill=PANEL)
    B=(128,274);C=(280,274);E=(280,173)
    d.line((B,C),fill=X,width=13);d.line((C,E),fill=Y,width=13)
    for pos,col in [(B,X),(C,Y),(E,P)]:dot(d,*pos,col,10)
    t(100,289,'base',18,DIM);t(246,289,'cotovelo',18,DIM);t(297,163,'ponta',18,DIM)
    t(148,238,'A₁ · 30 cm',23,X,True);t(303,216,'A₂ · 20 cm',23,Y,True)
    t(615,161,'Ombro 0°  ·  Cotovelo 90°',26,INK,True)
    t(615,208,'Ao converter coordenadas, leia da direita:',20,DIM)
    t(615,250,'ponta → cotovelo → base',26,P,True)
    for x,c in [(43,X),(440,Y),(838,P)]:
        d.rounded_rectangle((x,352,x+319,625),20,fill=PANEL)
    t(60,369,'A₁ · base, cotovelo',22,X,True);t(458,369,'A₂ · cotovelo, ponta',21,Y,True);t(856,369,'T · base, ponta',22,P,True)
    matrix(d,t,86,420,[['1','0','0,30'],['0','1','0'],['0','0','1']],dx=77,dy=46,size=24,scheme=(X,X,P))
    matrix(d,t,484,420,[['0','−1','0'],['1','0','0,20'],['0','0','1']],dx=77,dy=46,size=24,scheme=(Y,Y,P))
    matrix(d,t,882,420,[['0','−1','0,30'],['1','0','0,20'],['0','0','1']],dx=77,dy=46,size=24,scheme=(X,Y,P))
    t(401,486,'×',37,INK,True,anchor='mm');t(798,486,'=',37,INK,True,anchor='mm')
    t(61,585,'30 cm ao longo da base.',16,DIM);t(456,585,'20 cm após girar o cotovelo.',16,DIM);t(855,585,'A ponta em metros.',16,DIM)
    t(43,654,'ÚLTIMA COLUNA = POSIÇÃO DA PONTA',20,P,True)
    t(43,691,'x: 1×0 + 0×0,20 + 0,30×1 = 0,30 m',22,INK);t(620,691,'y: 0×0 + 1×0,20 + 0×1 = 0,20 m',22,INK)
    return im
if __name__=='__main__':
    for name,im in [('robo-colunas',frame1()),('robo-composicao',frame2())]:
        im.quantize(colors=96).save(name+'.png',optimize=True)
