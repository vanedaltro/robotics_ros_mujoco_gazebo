"""Malha fechada com as mesmas cores no diagrama e no robô. Requer Pillow."""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont
BG,W,INK,EDGE='#f2f6fc','#ffffff','#132946','#c6d5e7'
B,G,O='#155ba5','#087362','#9a4616'
def font(n,b=False):
    try:return ImageFont.truetype('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf',n)
    except OSError:return ImageFont.load_default(size=n)
def render(s,f):
    im=Image.new('RGB',(1280,835),BG);d=ImageDraw.Draw(im)
    def txt(x,y,v,n=19,c=INK,b=False,a='la'):
        d.text((x,y),v,font=font(n,b),fill=c,anchor=a)
    def box(xy,fill=W,c=EDGE,r=12,w=2):
        d.rounded_rectangle(xy,r,fill=fill,outline=c,width=w)
    def arrow(pts,c,p=False):
        d.line(pts,fill=c,width=4,joint='curve')
        x,y=pts[-1];u,v=pts[-2]
        if x>u: a=[(x,y),(x-11,y-6),(x-11,y+6)]
        elif x<u: a=[(x,y),(x+11,y-6),(x+11,y+6)]
        elif y>v:a=[(x,y),(x-6,y-11),(x+6,y-11)]
        else:a=[(x,y),(x-6,y+11),(x+6,y+11)]
        d.polygon(a,fill=c)
        if p:
            lengths=[abs(b[0]-a[0])+abs(b[1]-a[1]) for a,b in zip(pts,pts[1:])]
            l=f*sum(lengths)
            for a,b,n in zip(pts,pts[1:],lengths):
                if l<=n or b==pts[-1]:
                    q=min(l/n,1);x=a[0]+q*(b[0]-a[0]);y=a[1]+q*(b[1]-a[1]);break
                l-=n
            d.ellipse((x-10,y-10,x+10,y+10),fill=W,outline=c,width=3)
            d.ellipse((x-5,y-5,x+5,y+5),fill=c)
    def block(xy,title,sub,c,active):
        x,y,z,_=xy
        box(xy,('#e2efff' if c==B else '#e2f4ee' if c==G else '#faebdf') if active else W,c if active else EDGE)
        txt((x+z)//2,y+14,title,21,c,True,'mt');txt((x+z)//2,y+42,sub,16,INK,False,'mt')
    txt(28,24,'ROBÓTICA MÓVEL · 03',17,B,True)
    txt(28,54,'Onde entra a referência? Onde volta o sensor?',39,INK,True)
    txt(29,107,'A, B, C e D estão no modelo da planta. A malha fecha por fora.',23)
    box((23,146,1257,435))
    txt(47,160,'1 · Malha fechada com planta em espaço de estados',26,B,True)
    txt(47,233,'Referência',19,B,True);txt(47,265,'r = 1,00 m/s',17)
    d.ellipse((179,244,223,288),fill=W,outline=B,width=3)
    txt(201,266,'Σ',25,INK,True,'mm');txt(166,230,'+',20,B,True);txt(207,293,'−',22,G,True)
    block((271,230,465,304),'Controlador P','e = r − v medida',B,s==0)
    block((519,230,686,304),'Driver e motor','aplica torque',O,s==1)
    box((747,195,1109,331),'#e2efff' if s==2 else W,B if s==2 else EDGE)
    txt(928,209,'PLANTA · CARRINHO',22,B,True,'mt')
    txt(928,241,'ṡ = As + Bu     y = Cs + Du',23,INK,True,'mt')
    txt(928,273,'A: dinâmica    B: efeito do torque',17,INK,False,'mt')
    txt(928,300,'C: y = v    D = 0: sem atalho',17,G,False,'mt')
    txt(249,245,'e',18,B,True,'mm');txt(493,245,'cmd',15,B,True,'mm');txt(716,245,'u',18,O,True,'mm');txt(1158,234,'y = v',17,G,True,'mm')
    block((595,350,874,419),'Sensor / estimativa','velocidade medida',G,s==3)
    txt(280,353,'REALIMENTAÇÃO NEGATIVA',18,G,True)
    for p,c,on in [
        ([(149,266),(179,266)],B,s==0), ([(223,266),(271,266)],B,s==0),
        ([(465,266),(519,266)],B,s==1), ([(686,266),(747,266)],O,s==2),
        ([(1109,266),(1166,266),(1166,384),(874,384)],G,s==3),
        ([(595,384),(201,384),(201,288)],G,s==4)]:
        arrow(p,c,on)
    box((23,453,1257,749));txt(47,469,'2 · Os mesmos sinais no robô de duas rodas',26,B,True)
    txt(47,507,'Vista superior ilustrativa',17)
    box((395,555,837,692),'#e3ecf7','#89a4bd',20,3)
    for y in (538,679):
        box((682,y,757,y+30),'#263c56','#263c56',7)
        d.line((694,y+6,694,y+24),fill='#8094ac',width=3);d.line((745,y+6,745,y+24),fill='#8094ac',width=3)
    d.ellipse((802,613,824,635),fill='#91a9c0',outline='#3d5f7f',width=2)
    block((414,587,558,658),'Controlador','calcula erro',B,s==0)
    block((579,587,655,658),'Driver','atua',O,s==1)
    for y in (565,649):
        box((682,y,759,y+29),'#faebdf',O,6)
        txt(716,y+15,'Motor',14,O,True,'mm')
        d.ellipse((742,y+5,762,y+25),fill='#e2f4ee',outline=G,width=2)
    txt(55,594,'Meta de velocidade',20,B,True);txt(55,641,'sinal r',18,B)
    txt(147,704,'Pulsos dos encoders → estimativa de v',18,G,True)
    txt(934,533,'Encoders das rodas',21,G,True);txt(934,562,'Medem rotação (ω).',18)
    txt(934,626,'Motores das rodas',21,O,True);txt(934,656,'Aplicam torque (u).',18)
    for p,c,on in [
        ([(251,623),(414,623)],B,s==0), ([(558,623),(579,623)],B,s==1),
        ([(655,623),(667,623),(667,580),(682,580)],O,s==2),
        ([(667,623),(667,664),(682,664)],O,s==2),
        ([(762,580),(777,580),(777,664)],G,s==3),
        ([(762,664),(777,664),(777,727),(493,727),(493,658)],G,s in (3,4)),
        ([(777,580),(866,580),(866,546),(922,546)],G,False),
        ([(765,644),(874,644),(874,639),(922,639)],O,False)]:
        arrow(p,c,on)
    txt(29,767,'Bancada: v é lida diretamente da junta. No robô, o controlador estima v pela rotação das rodas se não houver patinagem.',18)
    cues=['A referência entra no comparador pelo +.','O controlador envia o comando ao driver.','O motor aplica torque u; A e B descrevem a resposta.','C seleciona v. No robô, a rotação das rodas alimenta a estimativa.','A velocidade medida volta pelo −. D = 0 não é a seta de feedback.']
    txt(29,796,cues[s],19,B if s<3 else G,True)
    return im
out=Path(sys.argv[1] if len(sys.argv)>1 else '.');out.mkdir(parents=True,exist_ok=True)
frames=[render(s,j/4) for s in range(5) for j in range(5)]
frames[0].save(out/'ep03-malha-fechada-robo.gif',save_all=True,append_images=frames[1:],duration=[100 if i%5<4 else 750 for i in range(25)],loop=0,optimize=True)
frames[-1].save(out/'ep03-malha-fechada-preview.png',optimize=True)
