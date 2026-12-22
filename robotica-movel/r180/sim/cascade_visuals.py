"""Diagramas e reprodução dos ensaios de velocidade do R180."""
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Circle, Arc
from matplotlib.animation import FuncAnimation
import mujoco as mj
import numpy as np

from .diagram import BLUE, INK, RED, TEAL, point
from .model import build_xml


def architecture():
    fig, ax = plt.subplots(figsize=(12, 3.9), layout="constrained")
    ax.set(xlim=(-.1,12.3), ylim=(-.3,4.1))
    ax.axis("off")

    def arrow(start, end, color):
        ax.annotate("", end, start, arrowprops=dict(arrowstyle="-|>", color=color, lw=1.8))

    def block(x, width, name, detail, color):
        ax.add_patch(FancyBboxPatch((x,2.3),width,1.12,boxstyle="round,pad=.08",
                                    fc=color+"10", ec=color, lw=1.6))
        ax.text(x+width/2,3.02,name,color=color,ha="center",weight="bold",fontsize=12)
        ax.text(x+width/2,2.55,detail,color=INK,ha="center",fontsize=10)

    block(1.3,2.2,"PI de velocidade","50 Hz  •  erro em m/s",TEAL)
    block(5.3,2.2,"PD de pitch","250 Hz  •  erro em rad",BLUE)
    block(9.4,2.55,"R180 no MuJoCo","1 kHz  •  duas rodas",INK)
    for start,end,name,color in [(0,1.22,"$v_{ref}$",TEAL),(3.58,5.22,r"$\theta_e+u$",TEAL),
                                 (7.58,9.32,r"$\tau$ por roda",BLUE)]:
        arrow((start,2.85),(end,2.85),color)
        ax.text((start+end)/2,3.12,name,color=color,ha="center",fontsize=12)
    for x,y,dest,name,color in [(10,1.42,6.4,"Pitch e giroscópio",BLUE),
                                (11.2,.35,2.4,"Velocidade estimada pelas rodas e pelo pitch",TEAL)]:
        ax.plot([x,x,dest],[2.22,y,y],color=color,lw=1.8)
        arrow((dest,y),(dest,2.22),color)
        ax.text((dest+x)/2,y+.15,name,ha="center",color=color,fontsize=11)
    return fig


def braking():
    fig, axes = plt.subplots(1,3,figsize=(11,3.3),layout="constrained")
    for ax, deg, title, speed in zip(axes,[0,-12,0],
            ["1   Avançando","2   Freando","3   Parado"],[1,.55,0]):
        ax.set(xlim=(-1.15,1.15),ylim=(-.5,2.15),aspect="equal")
        ax.axis("off")
        ax.set_title(title,color=INK,weight="bold")
        ax.plot([-1.1,1.1],[0,0],color=INK)
        ax.add_patch(Circle((0,.32),.32,ec=TEAL,fc="#e2f4ef",lw=2))
        ax.plot([0,0],[.32,1.84],":",color=INK)
        gx,gz=1.28*np.sin(np.radians(deg)),.32+1.28*np.cos(np.radians(deg))
        ax.plot([0,gx],[.32,gz],lw=4,color=BLUE)
        point(ax,gx,gz,RED)
        point(ax,0,.32,TEAL)
        ax.text(gx-.18,gz+.08,"G",color=RED)
        if speed:
            ax.annotate("",(speed,.32),(0,.32),arrowprops=dict(arrowstyle="-|>",lw=2,color=TEAL))
            ax.text(speed,.45,"v",color=TEAL)
        if deg:
            ax.add_patch(Arc((0,.32),1.6,1.6,theta1=90,theta2=102,color=RED))
            ax.annotate("",(-.98,.8),(0,.8),arrowprops=dict(arrowstyle="-|>",lw=2,color=RED))
            ax.text(-.65,.92,"a < 0",color=RED)
        ax.text(0,-.32,["v > 0,  φ = 0","v > 0,  φ < 0","v = 0,  φ = 0"][list(axes).index(ax)],
                color=INK,ha="center")
    return fig


def compare_video(ref, cfg, runs, period):
    model = mj.MjModel.from_xml_string(build_xml(ref,cfg,cad=True))
    replay = mj.MjData(model)
    camera = mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model,camera)
    camera.lookat[:] = [-.05,0,.086]
    camera.distance, camera.azimuth, camera.elevation = .38, 100, -13
    fig,axes = plt.subplots(1,2,figsize=(10,5.8))
    fig.subplots_adjust(left=.04,right=.98,top=.82,bottom=.31,wspace=.06)
    clock = fig.suptitle("",weight="bold",color=INK)
    graph = fig.add_axes([.1,.1,.84,.18])
    graph.set(xlim=(0,5),xlabel="Tempo simulado (s)",ylabel="Eixo (mm)")
    graph.axhline(0,color=INK,ls=":",lw=1)
    panels = []
    for ax,(name,run),color in zip(axes,runs.items(),(RED,TEAL)):
        ax.axis("off")
        image = ax.imshow(np.zeros((300,480,3),dtype=np.uint8))
        curve, = graph.plot([],[],color=color,lw=2,label=name)
        panels.append((image,ax.set_title("",fontsize=11,color=color),curve,name,run))
    graph.legend(loc="lower left",ncol=2,fontsize=8)
    positions = np.concatenate([run["x"][run["t"] <= 5] for run in runs.values()])
    graph.set_ylim(1000*positions.min()-8,1000*positions.max()+8)
    with mj.Renderer(model,height=300,width=480) as renderer:
        def draw(t):
            k = round(t/period)
            clock.set_text(f"Mesma soltura   •   {k*period:.3f} s   •   " + ("0,2×" if t < .4 else "1×"))
            for image,title,curve,name,run in panels:
                replay.qpos[:] = run["poses"][k]
                mj.mj_forward(model,replay)
                renderer.update_scene(replay,camera=camera)
                image.set_data(renderer.render())
                title.set_text(f"{name}   •   {1000*run['x'][k]:+.1f} mm   •   {1000*run['v'][k]:+.1f} mm/s")
                curve.set_data(run["t"][:k+1],1000*run["x"][:k+1])
        times = np.r_[np.arange(40)*.01,.4+np.arange(93)*.05]
        movie = FuncAnimation(fig,draw,frames=times,interval=50,repeat=True)
        plt.close(fig)
        return movie.to_html5_video()


def drive_video(run, radius, length):
    """Reconstrução plana do eixo e de G usando a trajetória do MuJoCo."""
    fig,(road,graph) = plt.subplots(2,1,figsize=(10,5))
    fig.subplots_adjust(left=.10,right=.97,top=.88,bottom=.13,hspace=.5)
    clock = fig.suptitle("",color=INK,weight="bold")
    road.set(xlim=(run["x"].min()-.08,run["x"].max()+.08),ylim=(-.01,.165),
             aspect="equal",xlabel="Posição do eixo (m)")
    road.set_yticks([])
    road.axhline(0,color=INK)
    road.axvline(0,ls=":",color=INK)
    tire = Circle((0,radius),radius,ec=TEAL,fc="#def4e9",lw=2)
    road.add_patch(tire)
    rod, = road.plot([],[],"o-",lw=4,color=BLUE)
    mass, = road.plot([],[],"o",ms=12,color=RED)
    graph.step(run["t"],run["goal"],where="post",color=RED,ls="--",label="Pedido")
    curve, = graph.plot([],[],color=TEAL,lw=2,label="Velocidade do eixo")
    cursor = graph.axvline(0,color=INK,ls=":")
    graph.set(xlim=(0,run["t"][-1]),ylim=(-.3,.3),xlabel="Tempo simulado (s)",ylabel="m/s")
    graph.legend(loc="upper right",ncol=2,fontsize=9)

    def draw(k):
        t,x,v,goal,phi = (run[key][k] for key in ("t","x","v","goal","phi"))
        tire.center = (x,radius)
        gx, gz = x+length*np.sin(phi),radius+length*np.cos(phi)
        rod.set_data([x,gx],[radius,gz])
        mass.set_data([gx],[gz])
        curve.set_data(run["t"][:k+1],run["v"][:k+1])
        cursor.set_xdata([t,t])
        clock.set_text(f"{t:.1f} s   •   pedido {goal:+.2f} m/s   •   medido {v:+.3f} m/s   •   φ {np.degrees(phi):+.2f}°")

    frames = np.searchsorted(run["t"], np.arange(0,run["t"][-1]+.001,.1))
    movie = FuncAnimation(fig,draw,frames=frames,interval=50,repeat=True)
    plt.close(fig)
    return movie.to_html5_video()


def drive_mujoco_video(ref, cfg, run):
    """Reprodução 3D da manobra completa, com câmera fixa e relógio da simulação."""
    model = mj.MjModel.from_xml_string(build_xml(ref, cfg, cad=True))
    replay = mj.MjData(model)
    t, x, v, goal = (run[key] for key in ("t", "x", "v", "goal"))
    assert run["poses"].shape == (len(t), model.nq)
    camera = mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model, camera)
    camera.lookat[:] = [(x.min()+x.max())/2, 0, .085]
    camera.distance, camera.azimuth, camera.elevation = .49, 95, -14
    fig, (view, graph) = plt.subplots(2, 1, figsize=(10, 6), height_ratios=[3, 1])
    fig.subplots_adjust(left=.09, right=.98, top=.89, bottom=.1, hspace=.28)
    clock = fig.suptitle("", color=INK, weight="bold", fontsize=13)
    view.axis("off")
    image = view.imshow(np.zeros((320, 960, 3), dtype=np.uint8))
    readout = view.set_title("", color=INK, fontsize=11)
    graph.step(t, goal, where="post", color=RED, ls="--", label="Pedido")
    graph.plot(t, v, color=TEAL, lw=2, label="Eixo")
    cursor = graph.axvline(0, color=INK, ls=":")
    dot, = graph.plot([], [], "o", color=TEAL)
    graph.set(xlim=(0,t[-1]), ylim=(-.3,.3), xlabel="Tempo simulado (s)", ylabel="m/s")
    graph.legend(loc="upper right", ncol=2, fontsize=9)
    with mj.Renderer(model, height=320, width=960) as renderer:
        def draw(k):
            replay.qpos[:] = run["poses"][k]
            mj.mj_forward(model, replay)
            renderer.update_scene(replay, camera=camera)
            image.set_data(renderer.render())
            cursor.set_xdata([t[k], t[k]])
            dot.set_data([t[k]], [v[k]])
            phase = {1: "Avanço", -1: "Ré", 0: "Parada"}[np.sign(goal[k])]
            clock.set_text(f"MuJoCo   •   {phase}   •   {t[k]:.2f} s   •   2×")
            readout.set_text(f"Posição {x[k]*1000:+.1f} mm    |    Pedido {goal[k]:+.2f} m/s    |    Eixo {v[k]:+.3f} m/s")

        frames = np.searchsorted(t, np.linspace(0,t[-1],round(t[-1]*25/2)+1))
        movie = FuncAnimation(fig, draw, frames=frames, interval=40, repeat=True)
        plt.close(fig)
        return movie.to_html5_video()
