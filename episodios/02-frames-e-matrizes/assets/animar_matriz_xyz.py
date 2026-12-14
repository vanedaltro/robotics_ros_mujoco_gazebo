"""GIF didático de cinemática: Python 3 + Pillow."""
from math import cos, sin, radians, pi, hypot
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

BG='#0c1830'; PANEL='#152744'; INK='#f5f8ff'; MUTED='#b2c5df'
BLUE='#88b9ff'; GREEN='#8be5c5'; ORANGE='#ffb374'; GRID='#304766'
ROOT=Path(__file__).resolve().parent
PALETTE=Image.new('P',(1,1))
PALETTE.putpalette([c for hexcol in (BG,PANEL,INK,MUTED,BLUE,GREEN,ORANGE,GRID,'#233f53','#314660') for c in bytes.fromhex(hexcol[1:])] + [0]*(3*(256-10)))

def font(s,which='normal'):
    return ImageFont.truetype({'normal':'DejaVuSans.ttf','bold':'DejaVuSans-Bold.ttf','mono':'DejaVuSansMono.ttf'}[which],s)

def matmul(a,b):
    return [[sum(a[i][k]*b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]

def elo(q,l):
    c,s=cos(radians(q)),sin(radians(q))
    return [[c,-s,l*c],[s,c,l*s],[0,0,1]]

def dados(q1,q2):
    a1=elo(q1,.30)
    t=matmul(a1,elo(q2,.20))
    e=(a1[0][2],a1[1][2]); p=(t[0][2],t[1][2])
    p_trig=(.30*cos(radians(q1))+.20*cos(radians(q1+q2)),.30*sin(radians(q1))+.20*sin(radians(q1+q2)))
    assert hypot(p[0]-p_trig[0],p[1]-p_trig[1])<1e-12
    return e,p,t

def n(v,k=2):
    return f'{0. if abs(v)<.5*10**-k else v:.{k}f}'.replace('.',',').replace('-','−')

def frame(q1,q2,spatial=False):
    im=Image.new('RGB',(1050,598),BG);d=ImageDraw.Draw(im)
    def text(x,y,t,s=20,c=INK,f='normal',anchor=None):
        d.text((x,y),t,font=font(s,f),fill=c,anchor=anchor)
    text(34,22,'ROBÓTICA DO ZERO  /  02',18,GREEN,'bold')
    text(34,49,'O braço se move. A matriz muda.',34,INK,'bold')
    d.rounded_rectangle((28,111,488,539),24,fill=PANEL);d.rounded_rectangle((508,111,1022,539),24,fill=PANEL)
    text(52,133,'BRAÇO VISTO DA BASE',17,MUTED,'bold')
    text(760,131,'3D · matriz homogênea 4×4' if spatial else '2D · matriz homogênea 3×3',22,GREEN,'bold',anchor='mt')

    def pt(x,y):return (86+x*675,382-y*675)
    exyp,pxyp,T=dados(q1,q2)
    for ngrid in range(0,6):
        xx=pt(ngrid*.10,0)[0];d.line((xx,176,xx,520),fill=GRID)
    for ngrid in range(-2,4):
        yy=pt(0,ngrid*.10)[1];d.line((61,yy,448,yy),fill=GRID)
    bx,by=pt(0,0);ex,ey=pt(*exyp);px,py=pt(*pxyp)
    d.line((61,by,451,by),fill=MUTED,width=2);d.line((bx,174,bx,521),fill=MUTED,width=2)
    d.polygon([(451,by),(442,by-4),(442,by+4)],fill=MUTED)
    d.polygon([(bx,174),(bx-4,183),(bx+4,183)],fill=MUTED)
    text(420,360,'+x',18,MUTED,'bold');text(97,178,'+y',18,MUTED,'bold')
    for fixed,start,end,vert in ((px,py,by,True),(py,bx,px,False)):
        lo,hi=sorted((start,end))
        for v in range(round(lo),round(hi),11):
            z=min(v+5,hi)
            d.line((fixed,v,fixed,z) if vert else (v,fixed,z,fixed),fill=ORANGE,width=2)
    d.line((bx,by,ex,ey),fill=BLUE,width=10);d.line((ex,ey,px,py),fill=GREEN,width=10)
    for x,y,c,s in [(bx,by,BLUE,8),(ex,ey,GREEN,9),(px,py,ORANGE,10)]:
        d.ellipse((x-s,y-s,x+s,y+s),fill=c)
    text(104,465,'⊙ +z sai da tela · braço no plano z = 0',16,ORANGE,'bold')
    text(108,494,'q₁ '+n(q1,1)+'°',18,BLUE,'bold');text(262,494,'q₂ '+n(q2,1)+'°',18,GREEN,'bold')
    if spatial:
        # Mesmo braço XY embutido no espaço: Rz gira x e y e preserva z.
        text(527,168,'Colunas 1–3: eixos locais girados.',17,MUTED)
        text(527,194,'Coluna 4: x, y, z da posição.',17,ORANGE,'bold')
        xs=[627,723,816,930]; ys=[274,320,366,414]
        names=['eixo x','eixo y','eixo z','posição']
        d.rounded_rectangle((827,249,985,385),12,fill='#233f53')
        d.rounded_rectangle((590,249,844,385),12,fill='#314660')
        for x,label in zip(xs,names):
            text(x,221,label,16,ORANGE if label=='posição' else BLUE,'bold','mt')
        vals=[[T[0][0],T[0][1],0,T[0][2]],[T[1][0],T[1][1],0,T[1][2]],[0,0,1,0],[0,0,0,1]]
        for i,row in enumerate(vals):
            text(524,ys[i],['x','y','z','fixa'][i],16,ORANGE if i<3 else MUTED,'bold','lm')
            for j,v in enumerate(row):
                text(xs[j],ys[i],n(v) if j==3 and i<3 else n(v) if i<2 and j<2 else str(round(v)),25,ORANGE if j==3 and i<3 else INK if i<3 else MUTED,'mono','mm')
        d.line([(584,246),(572,246),(572,437),(584,437)],fill=MUTED,width=2)
        d.line([(980,246),(992,246),(992,437),(980,437)],fill=MUTED,width=2)
        text(527,460,'z = 0 porque o braço não sai do plano XY.',17,ORANGE,'bold')
        text(527,490,'Última linha fixa: [0, 0, 0, 1].',17,MUTED)
    else:
        text(527,168,'Colunas 1–2: eixos locais girados.',17,MUTED)
        text(527,194,'Coluna 3: x, y da posição.',17,ORANGE,'bold')
        xs=[643,763,905];ys=[280,334,397]
        d.rounded_rectangle((589,250,818,361),12,fill='#314660')
        d.rounded_rectangle((836,250,970,425),12,fill='#233f53')
        for x,label in zip(xs,['eixo x','eixo y','posição']):
            text(x,220,label,16,ORANGE if label=='posição' else BLUE,'bold','mt')
        d.line([(586,246),(574,246),(574,429),(586,429)],fill=MUTED,width=2)
        d.line([(973,246),(985,246),(985,429),(973,429)],fill=MUTED,width=2)
        for i,row in enumerate(T):
            text(526,ys[i],['x','y','fixa'][i],16,ORANGE if i<2 else MUTED,'bold','lm')
            for j,v in enumerate(row):
                text(xs[j],ys[i],n(v) if i<2 else str(round(v)),32,ORANGE if j==2 and i<2 else INK if i<2 else MUTED,'mono','mm')
        text(527,454,'Ponta: x = '+n(pxyp[0])+' m  ·  y = '+n(pxyp[1])+' m',21,ORANGE,'bold')
        text(527,488,'Aqui não existe coluna ou linha espacial de z.',16,MUTED)
    text(34,562,'Elo 1: 30 cm    /    Elo 2: 20 cm    /    Na rotação, cada coluna é um eixo local',16,MUTED)
    return im

def main():
    poses=[(0,0),(0,90),(90,-90),(0,-90),(0,0)]
    for a,b,xy in [(0,0,(.50,0)),(0,90,(.30,.20)),(90,-90,(.20,.30)),(0,-90,(.30,-.20))]:
        _,p,_=dados(a,b)
        assert hypot(p[0]-xy[0],p[1]-xy[1])<1e-12
    frames=[];ds=[]
    for a,b in zip(poses,poses[1:]):
        for j in range(15):
            t=.5*(1-cos(pi*j/15))
            f=frame(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]))
            frames.append(f);ds.append(1350 if j==0 else 80)
            if j==0 and a==(0,90):
                card=frame(*a,spatial=True)
                card.save(ROOT/'onde-preencher-xyz.png')
                frames.append(card);ds.append(3300)
    frames[15].save(ROOT/'matriz-xy-rotulada.png')
    gif=[f.quantize(palette=PALETTE,dither=Image.Dither.NONE) for f in frames]
    gif[0].save(ROOT/'braco-matriz-xyz.gif',save_all=True,append_images=gif[1:],duration=ds,loop=0,optimize=True,disposal=1)
if __name__=='__main__':main()
