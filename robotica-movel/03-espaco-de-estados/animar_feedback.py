"""Desenha o diagrama e um GIF didático de dois ciclos de um P de velocidade."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

INK, SUB, BG, BORDER = '#142944', '#394f6b', '#f3f7fc', '#cbd8ea'
BLUE, GREEN, GOLD = '#195bad', '#08735f', '#9a4511'

def font(sz, bold=False):
    name='DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'
    try:
        return ImageFont.truetype(name,sz)
    except OSError:
        return ImageFont.load_default(size=sz)

def frame(stage=None, f=0, second=False):
    img=Image.new("RGB",(1120,650),BG)
    d=ImageDraw.Draw(img)
    def tx(x,y,s,size=25,c=INK,b=False,a='la'):
        d.text((x,y),s,font=font(size,b),fill=c,anchor=a)
    def box(rect, label, detail, value, active, color):
        x1,y1,x2,y2=rect; mid=(x1+x2)//2
        d.rounded_rectangle(rect,radius=15,fill=('#e0eefb' if color==BLUE else '#dbf3ed') if active else 'white',outline=color if active else BORDER,width=3 if active else 2)
        tx(mid,y1+32,label,24,color,True,'mm')
        tx(mid,y1+67,detail,18,SUB,False,'mm')
        tx(mid,y1+100,value,19,INK,True,'mm')
    def arrow(points,color=SUB):
        d.line(points,fill=color,width=4,joint='curve')
        x,y=points[-1]; px,py=points[-2]
        if x>px: tri=[(x,y),(x-11,y-7),(x-11,y+7)]
        elif x<px: tri=[(x,y),(x+11,y-7),(x+11,y+7)]
        elif y<py: tri=[(x,y),(x-7,y+11),(x+7,y+11)]
        else: tri=[(x,y),(x-7,y-11),(x+7,y-11)]
        d.polygon(tri,fill=color)
    tracks=[[(145,237),(197,237)],[(247,237),(303,237)],[(505,237),(570,237)],[(760,237),(820,237)],[(1030,237),(1060,237),(1060,411),(767,411)],[(546,411),(222,411),(222,267)]]
    old,new,err,torque=('0,50','0,56','0,50','0,050') if second else ('0,40','0,50','0,60','0,060')
    tx(35,26,'ROBÓTICA MÓVEL · 03',18,BLUE,True)
    tx(35,62,'Feedback: a medida volta ao controlador',37,INK,True)
    tx(36,117,'Exemplo de velocidade · malha fechada com realimentação negativa',23,SUB)
    for i,p in enumerate(tracks): arrow(p,GREEN if i>=4 else BLUE)
    d.ellipse((197,212,247,262),fill='white',outline=BLUE,width=3)
    tx(222,238,'Σ',26,INK,True,'mm')
    tx(175,196,'+',21,BLUE,True); tx(231,271,'−',22,GREEN,True)
    tx(48,200,'Meta r',24,BLUE,True); tx(48,251,'1,00 m/s',19)
    tx(275,207,'e',20,BLUE,True,'mm')
    tx(537,207,'u',20,BLUE,True,'mm')
    tx(790,197,'τ',20,BLUE,True,'mm')
    tx(1059,197,'v',20,GREEN,True,'mm')
    tx(320,382,'v medida',20,GREEN,True,'mm')
    box((303,173,505,300),'Controlador','P · Kp = 0,10',f'e = {err} m/s',stage==1,BLUE)
    box((570,173,760,300),'Atuador','driver + motor',f'τ = {torque} N·m',stage==2,BLUE)
    box((820,173,1030,300),'Planta','carrinho',f'v: {old} → {new} m/s',stage==3,BLUE)
    box((546,348,767,474),'Sensor','medição idealizada',f'v medida: {new} m/s',stage==4,GREEN)
    if stage is not None:
        path=tracks[stage]
        lengths=[abs(b[0]-a[0])+abs(b[1]-a[1]) for a,b in zip(path,path[1:])]
        s=f*sum(lengths)
        for a,b,length in zip(path,path[1:],lengths):
            if s<=length or b==path[-1]:
                scale=min(s/length,1)
                x=a[0]+(b[0]-a[0])*scale;y=a[1]+(b[1]-a[1])*scale
                break
            s-=length
        col=GREEN if stage>=4 else BLUE
        d.ellipse((x-14,y-14,x+14,y+14),fill='white',outline=col,width=3)
        d.ellipse((x-7,y-7,x+7,y+7),fill=col)
    d.rounded_rectangle((34,506,1086,602),radius=15,fill='white',outline=BORDER,width=2)
    messages=[('1. Meta e medida','Compare 1,00 m/s com a última leitura: '+old+' m/s.'),
              ('2. Controlador','Calcula o erro e multiplica por Kp para pedir torque.'),
              ('3. Atuador','O driver aciona o motor; o motor aplica torque ao carrinho.'),
              ('4. Planta','O carrinho acelera; a velocidade não muda de uma vez.'),
              ('5. Sensor','Mede a nova velocidade na próxima amostra.'),
              ('6. Retorno','A leitura volta com sinal negativo: o próximo erro é menor.')]
    title,detail=('Erro = referência − velocidade medida','O comando vai em azul; a nova medida volta em verde.') if stage is None else messages[stage]
    tx(55,520,title,24,BLUE if stage is None or stage<4 else GREEN,True)
    tx(55,555,detail,21,SUB)
    tx(35,620,'Ilustração didática · 2 ciclos de Euler, passo de 0,25 s · o tempo do GIF é esquemático',17,SUB)
    return img

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('saida',type=Path)
    out=cli.parse_args().saida
    out.mkdir(parents=True,exist_ok=True)
    frame().save(out/'ep03-feedback-diagrama.png',optimize=True)
    frames=[]; durations=[]
    for second in (False,True):
        for stage in range(6):
            for j in range(5):
                frames.append(frame(stage,j/4,second))
                durations.append(100 if j<4 else 450)
    frames[0].save(out/'ep03-feedback-animado.gif',save_all=True,append_images=frames[1:],duration=durations,loop=0,optimize=True)
if __name__=='__main__': main()
