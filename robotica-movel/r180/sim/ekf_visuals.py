"""Ilustrações da malha fechada e reprodução sincronizada do caderno 07."""
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
from matplotlib.patches import FancyBboxPatch, Ellipse
import mujoco as mj
from .diagram import INK, TEAL, BLUE, RED
from .model import build_xml


def diagram():
    fig,ax = plt.subplots(figsize=(12,4.1),layout="constrained")
    ax.set(xlim=(-.2,13.6),ylim=(-.1,4.65))
    ax.axis("off")
    def box(x,y,w,title,detail,color):
        ax.add_patch(FancyBboxPatch((x,y),w,1.0,boxstyle="round,pad=.07",
                                    ec=color,fc=color+"0e",lw=1.6))
        ax.text(x+w/2,y+.66,title,ha="center",color=color,weight="bold",fontsize=11)
        ax.text(x+w/2,y+.22,detail,ha="center",color=INK,fontsize=9)
    def link(points, color=INK):
        ax.plot(*zip(*points),color=color,lw=1.4)
        ax.annotate("",points[-1],points[-2],arrowprops=dict(arrowstyle="-|>",lw=1.6,color=color))
    box(.1,2.95,2.55,"R180 no MuJoCo","Física a 1 kHz",INK)
    box(3.4,2.95,2.6,"Sensores","Contagens e IMU",BLUE)
    box(6.8,2.95,2.5,"EKF a 250 Hz","Prever e corrigir",TEAL)
    box(10.15,2.95,3.05,"Controle em cascata","Pose, velocidade, pitch e yaw",INK)
    for start,end in [(2.72,3.33),(6.07,6.73),(9.37,10.08)]:
        link([(start,3.45),(end,3.45)])
    link([(11.65,2.88),(11.65,2.12),(.8,2.12),(.8,2.88)])
    ax.text(6.5,2.27,"Torques nas rodas esquerda e direita",ha="center",color=INK)
    link([(11.65,4.42),(11.65,4.03)])
    ax.text(11.25,4.27,"Trajetória",ha="right",color=INK)
    box(5,.16,3.3,"Avaliação","Erro real e incerteza",RED)
    link([(2,2.88),(2,.66),(4.93,.66)],RED)
    ax.text(3.4,.82,"Pose real",ha="center",color=RED)
    link([(8.65,2.88),(8.65,1.49),(10.4,1.49),(10.4,.66),(8.37,.66)],TEAL)
    ax.text(9.4,.82,"Estimativa",ha="center",color=TEAL)
    return fig


def covariance_view(run):
    fig,axes = plt.subplots(1,2,figsize=(10,3.6),layout="constrained")
    for ax,t in zip(axes,[2.,8.]):
        k = np.searchsorted(run["route"][:,0],t)
        cov = run["xy_cov"][k]*1e6
        values,vectors = np.linalg.eigh(cov)
        angle = np.degrees(np.arctan2(*vectors[:,1][::-1]))
        width,height = 2*np.sqrt(5.991*values[::-1])
        ax.add_patch(Ellipse((0,0),width,height,angle=angle,fc="#dcefea",ec=TEAL))
        dx,dy = 1000*(run["truth"][k,:2]-run["est"][k,:2])
        ax.plot(0,0,"+",color=TEAL,ms=14,mew=2,label="EKF")
        ax.plot(dx,dy,"o",color=RED,label="MuJoCo")
        bound = max(width/2,abs(dx),abs(dy),.5)*1.25
        ax.set(xlim=(-bound,bound),ylim=(-bound,bound),aspect="equal",
               xlabel="ΔX (mm)",ylabel="ΔY (mm)",title=f"Tempo {t:g} s")
        ax.legend(fontsize=8,loc="upper left",bbox_to_anchor=(1,1))
    return fig


def replay(ref,cfg,run):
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
    ax = fig.add_axes([.63,.40,.33,.43])
    route,real,est = run["route"],run["truth"],run["est"]
    t = route[:,0]
    ax.plot(route[:,1],route[:,2],"--",color=INK,lw=2,label="Alvo")
    ax.set(xlabel="X (m)",ylabel="Y (m)",aspect="equal")
    ax.margins(.18)
    graph = fig.add_axes([.09,.10,.85,.16])
    graph.set(xlim=(0,t[-1]),xlabel="Tempo simulado (s)",ylabel="Erro XY (mm)")
    cursor = graph.axvline(0,color=INK,ls=":")
    ground, = ax.plot([],[],color=RED,lw=3,label="MuJoCo")
    predicted, = ax.plot([],[],color=TEAL,lw=1.8,label="EKF")
    arrow = ax.quiver([0],[0],[1],[0],color=TEAL,angles="xy",scale=8,width=.012,zorder=5)
    ax.legend(ncol=3,loc="lower center",bbox_to_anchor=(.5,1.02),fontsize=8)
    distance = np.linalg.norm(real[:,:2]-est[:,:2],axis=1)*1000
    yaw_error = np.degrees(np.unwrap(real[:,2])-est[:,2])
    tracking = np.linalg.norm(real[:,:2]-route[:,1:3],axis=1)*1000
    graph.plot(t,tracking,color=RED,label="Real até o alvo")
    graph.plot(t,distance,color=TEAL,label="EKF até o real")
    graph.legend(loc="upper right",ncol=2,fontsize=8)
    with mj.Renderer(model,height=360,width=610) as renderer:
        def draw(k):
            data.qpos[:] = run["poses"][k]
            mj.mj_forward(model,data)
            camera.lookat[:] = (*real[k,:2],.086)
            renderer.update_scene(data,camera=camera)
            image.set_data(renderer.render())
            ground.set_data(*real[:k+1,:2].T)
            predicted.set_data(*est[:k+1,:2].T)
            arrow.set_offsets([est[k,:2]])
            arrow.set_UVC([np.cos(est[k,2])],[np.sin(est[k,2])])
            cursor.set_xdata([t[k]]*2)
            title.set_text(f'{t[k]:.1f} s   •   erro do EKF {distance[k]:.1f} mm   •   '
                           f'yaw real − estimado {yaw_error[k]:+.2f}°   •   2×')
        times = np.linspace(0,t[-1],round(t[-1]*10)+1)
        anim = FuncAnimation(fig,draw,frames=np.searchsorted(t,times),interval=50,repeat=True)
        plt.close(fig)
        return anim.to_html5_video()
