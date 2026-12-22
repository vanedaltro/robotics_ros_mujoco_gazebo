"""Ilustrações da cascata de pose e reprodução de trajetórias do R180."""
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
from matplotlib.patches import Arc, FancyBboxPatch, Polygon
import mujoco as mj
import numpy as np

from .diagram import BLUE, INK, RED, TEAL
from .model import build_xml


def cascade():
    fig, ax = plt.subplots(figsize=(13,5),layout="constrained")
    ax.set(xlim=(-.2,16.2),ylim=(-.25,6.2))
    ax.axis("off")

    def box(x,y,w,heading,detail,color):
        ax.add_patch(FancyBboxPatch((x,y),w,1.16,boxstyle="round,pad=.06",
                                    fc=color+"10",ec=color,lw=1.5))
        ax.text(x+w/2,y+.76,heading,ha="center",color=color,weight="bold",fontsize=11)
        ax.text(x+w/2,y+.27,detail,ha="center",color=INK,fontsize=9)

    def link(points, color, label, at):
        ax.plot(*zip(*points),color=color,lw=1.5)
        ax.annotate("",points[-1],points[-2],arrowprops=dict(arrowstyle="-|>",lw=1.5,color=color))
        ax.text(*at,label,color=color,ha="center",fontsize=10)

    box(.1,2.72,2.55,"Pose · 50 Hz","X, Y e rumo",INK)
    box(4,4.45,2.6,"PI de velocidade","50 Hz",TEAL)
    box(8.1,4.45,2.45,"PD de pitch","250 Hz",TEAL)
    box(6,1.45,2.6,"PD de yaw","250 Hz",BLUE)
    box(11.6,2.72,1.65,"Torques","u ± Δ",INK)
    box(14.1,2.72,1.9,"MuJoCo","1 kHz",INK)
    link([(1.4,3.95),(1.4,5.03),(3.95,5.03)],TEAL,"Velocidade",(2.7,5.22))
    link([(6.66,5.03),(8.04,5.03)],TEAL,"Pitch",(7.35,5.22))
    link([(10.61,5.03),(12.4,5.03),(12.4,3.95)],TEAL,"u",(11.55,5.22))
    link([(1.4,2.66),(1.4,2.03),(5.94,2.03)],BLUE,"Rumo e taxa de giro",(3.8,2.22))
    link([(8.66,2.03),(12.4,2.03),(12.4,2.66)],BLUE,"Δ",(10.5,2.22))
    link([(13.31,3.3),(14.04,3.3)],INK,"", (13.65,3.5))
    link([(15,2.66),(15,.45),(.48,.45),(.48,2.66)],RED,
         "Posição e orientação medidas no simulador",(7.6,.65))
    ax.text(.48,4.42,"Trajetória",ha="center",color=INK,weight="bold",fontsize=9)
    ax.annotate("",(.48,3.96),(.48,4.32),arrowprops=dict(arrowstyle="-|>",color=INK))
    return fig


def local_errors():
    fig,ax = plt.subplots(figsize=(9,4.4),layout="constrained")
    ax.set(xlim=(-1.25,4.6),ylim=(-.95,2.9),aspect="equal")
    ax.axis("off")
    a = np.radians(18)
    front = np.array([np.cos(a),np.sin(a)])
    left = np.array([-front[1],front[0]])
    foot = 3*front
    goal = foot+1.4*left
    corners = np.array([[-.5,-.4],[.5,-.4],[.5,.4],[-.5,.4]]) @ np.array([front,left])
    ax.add_patch(Polygon(corners,fc="#e3eff5",ec=INK))
    for end,label in [(np.array([3.9,0]),"X"),(np.array([0,2.55]),"Y")]:
        ax.annotate("",end,(0,0),arrowprops=dict(arrowstyle="->",color=INK))
        ax.text(*(end+.06),label,color=INK)
    ax.add_patch(Arc((0,0),2.4,2.4,theta1=0,theta2=18,color=INK))
    ax.text(1.29,.12,"ψ",color=INK,fontsize=14)
    ax.plot([0,goal[0]],[0,goal[1]],":",color=RED)
    for start,end,color in [(np.zeros(2),foot,TEAL),(foot,goal,BLUE)]:
        ax.annotate("",end,start,arrowprops=dict(arrowstyle="-|>",color=color,lw=3))
    ax.plot(0,0,"o",color=INK)
    ax.plot(*goal,"o",color=RED)
    ax.text(-.99,-.78,"Eixo (X, Y)",color=INK)
    ax.text(1.34,.73,"Avanço  eₓ",rotation=18,ha="center",color=TEAL,weight="bold")
    ax.text(2.95,1.68,"Lateral  eᵧ",color=BLUE,weight="bold")
    ax.text(goal[0]-.07,goal[1]+.18,"Alvo atual (Xᵈ, Yᵈ)",ha="center",color=RED,weight="bold")
    return fig


def movie(ref,cfg,run,baseline):
    model = mj.MjModel.from_xml_string(build_xml(ref,cfg,cad=True))
    data = mj.MjData(model)
    camera = mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model,camera)
    camera.distance,camera.azimuth,camera.elevation = .4,110,-22
    fig = plt.figure(figsize=(11,6.6))
    view = fig.add_axes([.015,.33,.54,.55])
    view.axis("off")
    image = view.imshow(np.zeros((360,610,3),dtype=np.uint8))
    title = fig.suptitle("",color=INK,weight="bold")
    ax = fig.add_axes([.62,.39,.35,.45])
    ax.plot(run["xd"],run["yd"],"--",color=RED,lw=2,label="Referência")
    ax.set(xlabel="X (m)",ylabel="Y (m)",aspect="equal")
    ax.margins(.18)
    line, = ax.plot([],[],color=TEAL,lw=2,label="Com posição")
    old, = ax.plot([],[],color=BLUE,ls=":",lw=2,label="Sem posição")
    ax.plot(run["x"][0],run["y"][0],"o",color=INK,ms=4)
    target, = ax.plot([],[],"o",color=RED,ms=7)
    pointer = ax.quiver([0],[0],[1],[0],color=INK,angles="xy",scale=8,width=.012,zorder=5)
    ax.legend(ncol=3,loc="lower center",bbox_to_anchor=(.5,1.02),fontsize=8)
    graph = fig.add_axes([.09,.10,.85,.17])
    for trace,color,style in [(baseline,BLUE,":"),(run,TEAL,"-")]:
        graph.plot(trace["t"],1000*error(trace),style,color=color,lw=2)
    cursor = graph.axvline(0,color=INK,ls=":")
    graph.set(xlim=(0,run["t"][-1]),xlabel="Tempo simulado (s)",ylabel="Erro XY (mm)")
    distance = error(run)
    with mj.Renderer(model,height=360,width=610) as renderer:
        def draw(k):
            data.qpos[:] = run["poses"][k]
            mj.mj_forward(model,data)
            camera.lookat[:] = (run["x"][k],run["y"][k],.086)
            renderer.update_scene(data,camera=camera)
            image.set_data(renderer.render())
            target.set_data([run["xd"][k]],[run["yd"][k]])
            for trace,artist in [(run,line),(baseline,old)]:
                artist.set_data(trace["x"][:k+1],trace["y"][:k+1])
            pointer.set_offsets([[run["x"][k],run["y"][k]]])
            pointer.set_UVC([np.cos(run["yaw"][k])],[np.sin(run["yaw"][k])])
            cursor.set_xdata([run["t"][k]]*2)
            title.set_text(f'{run["t"][k]:.1f} s   •   erro XY {distance[k]*1000:.1f} mm   •   '
                           f'yaw {np.degrees(run["yaw"][k]):+.1f}°   •   pitch relativo {np.degrees(run["phi"][k]):+.2f}°   •   2×')
        times = np.linspace(0,run["t"][-1],round(run["t"][-1]*10)+1)
        anim = FuncAnimation(fig,draw,frames=np.searchsorted(run["t"],times),interval=50,repeat=True)
        plt.close(fig)
        return anim.to_html5_video()


def error(run):
    return np.hypot(run["xd"]-run["x"],run["yd"]-run["y"])
