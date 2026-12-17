"""Figuras analíticas do episódio. Não são renderizações físicas."""
from io import BytesIO
from math import cos, sin, degrees
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon, Rectangle, FancyBboxPatch
from PIL import Image
OUT=Path(__file__).resolve().parent.parent/"assets"
BG='#101a29';GRID='#253a50';T='#f1f6fd';M='#bac9d9';X='#76b7ff';Y='#65e3bd';W='#ffbb72'
COL=[Y,W,W,Y]; ORDER=['DE','DD','TE','TD']
a,b,r=.16,.15,.05
positions=np.array([[a,b],[a,-b],[-a,b],[-a,-b]])
sigs=[-1,1,1,-1]
plt.rcParams.update({"font.family":"DejaVu Sans","text.color":T,"figure.facecolor":BG,"axes.facecolor":BG})
def fig(title,sub):
    f=plt.figure(figsize=(12.8,7.2),dpi=100)
    f.text(.062,.93,'ROBÓTICA MÓVEL DO ZERO     /     EPISÓDIO 06',color=Y,weight='bold',fontsize=12)
    f.text(.062,.86,title,weight='bold',fontsize=29)
    f.text(.062,.806,sub,color=M,fontsize=13)
    return f
def box(ax,x,y,yaw,u=None,labels=False):
    c,s=cos(yaw),sin(yaw)
    def tr(p):return np.array(p)@np.array([[c,s],[-s,c]])+[x,y]
    body=[(-.198,-.112),(.198,-.112),(.198,.112),(-.198,.112)]
    ax.add_patch(Polygon(tr(body),closed=True,facecolor='#243a50',edgecolor='#7492ad',lw=1.4,zorder=3))
    ax.plot(*tr([[0,0]])[0],marker='o',color=X,zorder=7,ms=4)
    ax.annotate('',xy=tr([[.10,0]])[0],xytext=tr([[.031,0]])[0],arrowprops={'arrowstyle':'->','color':X,'lw':2},zorder=7)
    for i,((px,py),sgn) in enumerate(zip(positions,sigs)):
        w=np.array([[-.048,-.022],[.048,-.022],[.048,.022],[-.048,.022]])+[px,py]
        ax.add_patch(Polygon(tr(w),closed=True,facecolor=COL[i],edgecolor=BG,lw=1,zorder=5))
        for d in [-.025,0,.025]:
            pts=tr([[px+d-.012,py-sgn*.012],[px+d+.012,py+sgn*.012]])
            ax.plot(*pts.T,color=BG,lw=1.1,zorder=6)
        if u is not None:
            p=tr([[px,py+(.066 if py>0 else -.066)]])[0]
            ax.text(*p,("+" if u[i]>0 else "−")+f'{abs(u[i]):g}',ha='center',va='center',color=COL[i],size=10,zorder=8)
    if labels:
        for i,(px,py) in enumerate(positions):
            ax.text(px,py+(.047 if py>0 else -.060),ORDER[i],ha='center',color=COL[i],weight='bold',size=13)
def geometry():
    f=fig('Um X de roletes muda o movimento','Vista superior • +X para frente • +Y para a esquerda • +ω anti-horário')
    ax=f.add_axes([.065,.12,.43,.61]);ax.set(xlim=(-.30,.31),ylim=(-.275,.277));ax.set_aspect('equal');ax.axis('off')
    box(ax,0,0,0,labels=True)
    # Lines through wheel centers depict the orientation of the bottom roller axes.
    for i,((px,py),sgn) in enumerate(zip(positions,sigs)):
        ax.plot([px-.068,px+.068],[py-sgn*.068,py+sgn*.068],ls='--',lw=1.1,color=COL[i],alpha=.75,zorder=4)
    ax.annotate('',xy=(.16,-.247),xytext=(-.16,-.247),arrowprops=dict(arrowstyle='<->',color=M))
    ax.text(0,-.270,'Entre-eixos = 2a = 0,32 m',ha='center',color=M,fontsize=11)
    ax.annotate('',xy=(-.265,.15),xytext=(-.265,-.15),arrowprops=dict(arrowstyle='<->',color=M))
    ax.text(-.285,0,'Bitola 2b',rotation=90,ha='center',va='center',color=M,fontsize=10)
    ax.text(.073,.019,'+x',color=X,fontsize=12)
    ax.annotate('',xy=(0,.086),xytext=(0,.021),arrowprops=dict(arrowstyle='->',color=Y,lw=2)); ax.text(-.02,.096,'+y',color=Y,fontsize=12)
    for i,(label,text,color) in enumerate([
        ('01   O MOTOR GIRA A RODA','Cada roda tem seu próprio eixo motorizado.',X),
        ('02   O ROLETE GIRA LIVRE','O rolete alivia o movimento numa diagonal.',Y),
        ('03   AS DIAGONAIS SE SOMAM','Pares opostos criam translação lateral.',W),
    ]):
        yy=.674-i*.159
        f.text(.525,yy,label,color=color,fontsize=18,weight='bold')
        f.text(.525,yy-.055,text,color=M,fontsize=14)
    f.text(.525,.157,'r nominal = 5 cm    •    a+b = 0,31 m',fontsize=15,color=T)
    f.text(.525,.101,'Tracejado: eixo do rolete no contato.',fontsize=12,color=M)
    f.savefig(OUT/'ep06-roletes-x.png');plt.close(f)
def matrix():
    f=fig('Da velocidade do chassi às rodas','ω das rodas em rad/s = (1/r) × tabela × [vₓ, vᵧ, ω] do chassi')
    xs=[.144,.383,.584,.817]
    for i,(x,l,col) in enumerate(zip(xs,['Roda','Avanço vₓ','Lateral vᵧ','Giro ω'],[M,X,Y,W])):
        f.text(x,.673,l,ha='center',fontsize=17,weight='bold',color=col)
    vals=[('DE','+1','−1','−(a+b)'),('DD','+1','+1','+(a+b)'),('TE','+1','+1','−(a+b)'),('TD','+1','−1','+(a+b)')]
    for j,row in enumerate(vals):
        yy=.585-j*.098
        f.add_artist(Rectangle((.067,yy-.045),.866,.085,facecolor='#192a3e',transform=f.transFigure))
        for i,val in enumerate(row):
            f.text(xs[i],yy-.012,val,ha='center',fontsize=20,color=([COL[j],X,Y,W][i]))
    f.text(.068,.161,'Exemplo: +0,20 m/s para a esquerda → [−4, +4, +4, −4] rad/s.',fontsize=18,color=Y,weight='bold')
    f.text(.068,.095,'O posto é 3. Quatro rodas fornecem uma restrição extra, útil para conferir os encoders.',fontsize=12,color=M)
    f.savefig(OUT/'ep06-matriz-chave.png');plt.close(f)
def anim():
    frames=[]
    for t in np.linspace(0,2,33):
        f=fig('Um carrinho, três movimentos','Animação cinemática ideal  •  velocidades constantes  •  vista superior')
        for j,(name,x,y,yaw,u) in enumerate([
            ('01   RETA',.2*t,0,0,[4,4,4,4]),
            ('02   LATERAL',0,.2*t,0,[-4,4,4,-4]),
            ('03   GIRO',0,0,.30*t,[-1.86,1.86,-1.86,1.86]),
        ]):
            left=.064+j*.30
            ax=f.add_axes([left,.218,.274,.478]);ax.set(xlim=(-.28,.66),ylim=(-.27,.65));ax.set_aspect('equal')
            ax.set_xticks(np.arange(-.2,.61,.2));ax.set_yticks(np.arange(-.2,.61,.2))
            ax.grid(color=GRID);ax.tick_params(colors=M,labelsize=8,length=0)
            for sp in ax.spines.values(): sp.set_visible(False)
            ax.set_title(name,color=[X,Y,W][j],weight='bold',fontsize=13,pad=10)
            ax.plot([0,x],[0,y],color=X if j==0 else Y,lw=2)
            box(ax,x,y,yaw,u)
            foot=[f'x = {x*100:04.1f} cm',f'y = {y*100:04.1f} cm',f'θ = {degrees(yaw):04.1f}°'][j].replace('.',',')
            f.text(left+.029,.154,foot,color=[X,Y,W][j],size=16,weight='bold')
        f.text(.065,.080,f't = {t:0.2f} s'.replace('.',','),color=T,size=14)
        f.text(.365,.080,'Sinais nas rodas: velocidade de acionamento em rad/s.',color=M,size=13)
        buf=BytesIO();f.savefig(buf,format='png');plt.close(f);buf.seek(0);frames.append(Image.open(buf).convert('RGB').resize((960,540)))
    frames[0].save(OUT/'ep06-tres-movimentos.gif',save_all=True,append_images=frames[1:],duration=[67]*32+[1050],loop=0,optimize=True)
if __name__=='__main__':
    OUT.mkdir(exist_ok=True);geometry();matrix();anim()
