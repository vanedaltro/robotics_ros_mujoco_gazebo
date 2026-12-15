from math import cos,sin,radians
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from lab_mujoco import run

OUT=Path(__file__).with_name("figuras")
OUT.mkdir(exist_ok=True)
BG="#0c1828"; CARD="#142840"; WHITE="#eff7ff"; MUTED="#a9bdcf"
TEAL="#55e3cd"; GOLD="#ffd17e"; ROSE="#ff9dbb"; GRID="#39506b"
F=Path("/usr/share/fonts/truetype/dejavu")
def tx(d,x,y,s,n=18,c=WHITE,b=False):
    d.text((x,y),s,font=ImageFont.truetype(str(F/("DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf")),n),fill=c)
def panel(d,b):d.rounded_rectangle(b,18,fill=CARD,outline=GRID,width=2)
def canvas(w,h):
    i=Image.new("RGB",(w,h),BG)
    return i,ImageDraw.Draw(i)
def header(d,title,sub):
    tx(d,34,21,"ROBÓTICA DO ZERO   /   EP. 12   /   BLOCO 3",17,TEAL,True)
    tx(d,34,51,title,37,WHITE,True);tx(d,34,104,sub,18,MUTED)
def dot(d,x,y,c,r=7):d.ellipse((x-r,y-r,x+r,y+r),fill=c)

im,d=canvas(1120,630)
header(d,"ROS 2 e Gazebo: do sensor ao motor","O mesmo braço, agora com mensagens, timestamps e um nó de controle.")
for i,(ttl,sub,spec,c) in enumerate([("01  Medição","Gazebo + broadcaster","/joint_states",TEAL),("02  Decisão","Nó Python (rclpy)","PD + feedforward",GOLD),("03  Atuação","ros2_control + motor","/esforco/commands",ROSE)]):
    x=35+359*i
    panel(d,(x,178,x+323,357))
    tx(d,x+19,201,ttl,28,c,True);tx(d,x+19,255,sub,20);tx(d,x+19,300,spec,19,MUTED)
    if i<2: tx(d,x+324,242,"→",28,MUTED,True)
panel(d,(35,398,1076,572))
tx(d,60,419,"Dois relógios, duas perguntas",25,WHITE,True)
tx(d,61,469,"/clock (tempo simulado): quanto tempo passou desde a medição?",22,TEAL)
tx(d,61,515,"Relógio monotônico: há quanto tempo não chega uma leitura válida?",22,GOLD)
im.save(OUT/"fluxo-ros2.png",optimize=True)

im,d=canvas(1120,630)
header(d,"Quando a medição deixa de chegar","Bancada simulada: o watchdog para de repetir torque, mas zero não sustenta o braço.")
panel(d,(33,157,1087,593))
x0,x1=116,1040
def xy(t,q):return (x0+(x1-x0)*t/560,222-3.55*q)
for q in (0,-10,-20,-30,-40,-50,-60):
    _,y=xy(0,q);d.line((x0,y,x1,y),fill=GRID,width=1);tx(d,71,y-10,f"{q}°",16,MUTED)
for t in range(0,561,80):
    x,_=xy(t,0);tx(d,x-14,465,str(t),16,MUTED)
for t,lab,c,dy in [(190,"190 ms: última leitura anterior à falha",TEAL,529),(270,"270 ms: zera torque",ROSE,501),(450,"450 ms: retoma leitura",GOLD,553)]:
    X,_=xy(t,0);d.line((X,220,X,459),fill=c,width=2);tx(d,122,dy,lab,17,c,True)
for mode,c,lab,x in [("nominal",TEAL,"Sem falha",116),("watchdog",ROSE,"Watchdog",340),("repetir",GOLD,"Repete torque antigo",569)]:
    pts=[xy(t,q) for t,q,*_ in run(mode) if t<=560]
    d.line(pts,fill=c,width=4)
    tx(d,x,178,lab,19,c,True)
tx(d,893,178,"tempo (ms)",15,MUTED)
im.save(OUT/"replay-watchdog.png",optimize=True)

ims=[]
nominal=run("nominal"); failed=run("watchdog")
for j in range(0,80,2):
    i,d=canvas(800,450)
    t,q,_,state,u=failed[j]
    tx(d,22,16,f"BANCADA  /  {t:03d} ms",23,WHITE,True)
    tx(d,22,51,"Sensor → decisão → motor",17,MUTED)
    for k,(aa,tt) in enumerate([(nominal[j],"Leitura normal"),(failed[j],"Com interrupção")]):
        x=22+k*383
        c=ROSE if aa[3]=="stale" else TEAL
        panel(d,(x,91,x+369,400))
        tx(d,x+20,110,tt,20,WHITE,True)
        tx(d,x+20,147,"Amostra vencida" if aa[3]=="stale" else "Amostra utilizável",17,c,True)
        q0=radians(aa[1]);px=x+52;py=211
        d.line((px,py,px+164,py),fill=GRID,width=3)
        xx=px+164*cos(q0);yy=py-164*sin(q0)
        d.line((px,py,xx,yy),fill=c,width=10);dot(d,px,py,WHITE);dot(d,xx,yy,c)
        tx(d,x+20,170,f"{aa[1]:+.1f}°".replace(".",","),19,c,True)
        tx(d,x+20,366,f"Torque: {aa[4]:+.3f} N·m".replace(".",","),20,c,True)
    tx(d,22,417,"Sem torques novos, o último valor não vira autorização para continuar.",16,MUTED)
    ims.append(i)
pal=Image.new("P",(1,1))
palette=[byte for c in (BG,CARD,WHITE,MUTED,TEAL,GOLD,ROSE,GRID) for byte in bytes.fromhex(c[1:])]
pal.putpalette(palette+[0]*(768-len(palette)))
frames=[i.quantize(palette=pal,dither=Image.Dither.NONE) for i in ims]
frames[0].save(OUT/"watchdog.gif",save_all=True,append_images=frames[1:],duration=[450]+[80]*38+[1200],loop=0,optimize=True)
frames[18].convert("RGB").save("/tmp/ros-watchdog-preview.png")
