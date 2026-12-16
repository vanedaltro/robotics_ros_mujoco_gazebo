"""Ilustração do produto 4×4, em metros, para a pose da conta à mão."""
from PIL import Image, ImageDraw
from animar import BG, PANEL, WHITE, MUTED, COLORS, font, ASSETS
from braco_3r import transforms, fk

def mul(a,b):
    return [[sum(x*y for x,y in zip(row,col)) for col in zip(*b)] for row in a]

a,b,c=transforms((90,0,90))
ab=mul(a,b)
abc=mul(ab,c)
assert all(abs(x-y)<1e-12 for r,s in zip(fk((90,0,90)),abc) for x,y in zip(r,s))
assert all(abs(abc[i][3]-target)<1e-12 for i,target in enumerate((0,.3,.3)))

im=Image.new('RGB',(1440,965),BG);d=ImageDraw.Draw(im)
def text(x,y,s,n=24,c=WHITE,b=False,a=None):
    d.text((x,y),s,font=font(n,b),fill=c,anchor=a)
def matrix(x,y,label,m,col,w=408,rowmark=None,colmark=None,cell=None):
    d.rounded_rectangle((x,y,x+w,y+241),18,fill=PANEL,outline=col,width=2)
    text(x+18,y+14,label,23,col,True)
    left=x+(w-270)//2
    for k in range(4):
        for j in range(4):
            xx,yy=left+74*j,y+69+38*k
            marked=(rowmark==k or colmark==j or cell==(k,j))
            if marked:
                d.rounded_rectangle((xx-34,yy-3,xx+34,yy+28),6,fill='#534666')
            v=m[k][j];v=0 if abs(v)<.005 else v
            val=f'{v:.2f}'.replace('.',',').replace('-','−') if v not in (-1,0,1) else str(int(v)).replace('-','−')
            text(xx,yy,val,24,WHITE if not marked else '#fae9ff',True,'mt')
    for j,sign in [(left-43,1),(left+263,-1)]:
        d.line([(j+sign*9,y+61),(j,y+61),(j,y+218),(j+sign*9,y+218)],fill=col,width=3)

text(39,26,'ROBÓTICA DO ZERO  /  EPISÓDIO 2.5',22,COLORS[0],True)
text(39,65,'A ordem da multiplicação, lado a lado',50,WHITE,True)
text(39,135,'Pose da conta à mão: q₁ = 90°, q₂ = 0°, q₃ = 90°   ·   translação em metros',24,MUTED)
for x,l,m,col in [(40,'A₁ · BASE',a,COLORS[0]),(516,'A₂ · OMBRO',b,COLORS[1]),(992,'A₃ · COTOVELO',c,COLORS[2])]:
    matrix(x,188,l,m,col)
for x in [482,958]:text(x,306,'×',40,WHITE,True,'mm')
text(50,458,'1  Faça A₁ × A₂. Depois, multiplique o resultado por A₃.',27,WHITE,True)
for x,l,m,col,opts in [(40,'A₁ × A₂ · INTERMEDIÁRIA',ab,COLORS[1],{'rowmark':1}),(516,'A₃ · COTOVELO',c,COLORS[2],{'colmark':3}),(992,'T₀₃ · POSE DA PONTA',abc,WHITE,{'cell':(1,3)})]:
    matrix(x,513,l,m,col,**opts)
text(482,632,'×',40,WHITE,True,'mm');text(958,632,'=',40,WHITE,True,'mm')
text(50,787,'2  Linha 2 × coluna 4 dá y:  1×0 + 0×0 + 0×0,20 + 0,30×1 = 0,30 m.',28,WHITE,True)
text(50,842,'Ao aplicar a um ponto, é A₃ que atua primeiro: ponta → cotovelo → ombro → base.',23,MUTED)
text(50,891,'Posição: x = 0,00 m    y = 0,30 m    z = 0,30 m',26,'#d8ceff',True)
im.save(ASSETS/'produto-das-matrizes-3r.png')
