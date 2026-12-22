"""Geometria da tração diferencial e reprodução dos dados do MuJoCo."""
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
from matplotlib.patches import Rectangle, Arc
import mujoco as mj
import numpy as np

from .diagram import INK, RED, TEAL, BLUE
from .model import build_xml


def wheels():
    fig, axes = plt.subplots(1, 3, figsize=(12, 3.7), layout="constrained")
    examples = [
        ("Reta", .85, .85, "v > 0   •   Ω = 0"),
        ("Curva à esquerda", .32, 1.14, "v > 0   •   Ω > 0"),
        ("Giro à esquerda", -.82, .82, "v = 0   •   Ω > 0"),
    ]
    for ax, (title, left, right, detail) in zip(axes, examples):
        ax.set(aspect="equal", xlim=(-1.75, 1.8), ylim=(-1.32, 1.47))
        ax.set_title(title, weight="bold", color=INK, fontsize=13)
        ax.axis("off")
        ax.add_patch(Rectangle((-.44,-.55),.88,1.1,fc="#e0edf4",ec=INK))
        ax.plot([0,0],[-.69,.69],":",color=INK)
        ax.annotate("",(.74,0),(0,0),arrowprops=dict(arrowstyle="-|>",color=INK,lw=2))
        ax.text(.78,0,"+X",va="center",color=INK)
        for y, velocity, color, side in [(.7,left,TEAL,"E"),(-.7,right,BLUE,"D")]:
            ax.add_patch(Rectangle((-.25,y-.085),.5,.17,fc=color))
            ax.text(0,y,side,ha="center",va="center",color="white",weight="bold")
            start = .25*np.sign(velocity)
            ax.annotate("",(start+velocity,y),(start,y),
                        arrowprops=dict(arrowstyle="-|>",color=color,lw=2.5))
        if right > left:
            ax.add_patch(Arc((0,0),1.92,1.92,theta1=103,theta2=199,color=RED,lw=2))
            ax.annotate("",(-.83,-.5),(-.92,-.3),arrowprops=dict(arrowstyle="-|>",color=RED,lw=2))
            ax.text(-1.27,.18,"+Ω",color=RED)
        ax.text(0,-1.2,detail,ha="center",color=INK,fontsize=11)
    return fig


def reference_xy(run):
    t = run["t"]
    path = run["target_v"]*np.exp(1j*run["goal"])
    return np.r_[0j, np.cumsum(np.diff(t)*(path[1:]+path[:-1])/2)]


def map_view(ax, run, spin):
    scale = 1000 if spin else 1
    unit = "mm" if spin else "m"
    ideal = reference_xy(run)*scale
    ax.plot(ideal.real,ideal.imag,"--",color=RED,label="Referência",lw=1.6)
    ax.plot(0,0,"+",ms=12,color=RED,mew=2)
    x, y = run["x"]*scale, run["y"]*scale
    area = np.array([np.r_[x,ideal.real], np.r_[y,ideal.imag]])
    center = (area.min(axis=1)+area.max(axis=1))/2
    span = max(np.ptp(area,axis=1).max()*1.45, 4 if spin else .5)
    ax.set(xlim=center[0]+span*np.array([-.5,.5]), ylim=center[1]+span*np.array([-.5,.5]),
           aspect="equal", xlabel=f"X ({unit})", ylabel=f"Y ({unit})")
    ax.set_title("Centro do eixo • escala ampliada" if spin else "Trajetória do eixo",color=INK)
    line, = ax.plot([],[],color=TEAL,lw=2.5,label="MuJoCo")
    pointer = ax.quiver([0],[0],[1],[0],color=INK,angles="xy",scale_units="xy",
                        scale=8/span,width=.013,zorder=6)
    return x,y,line,pointer


def replay_video(ref, cfg, run, *, spin):
    model = mj.MjModel.from_xml_string(build_xml(ref,cfg,cad=True))
    data = mj.MjData(model)
    camera = mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model,camera)
    camera.distance, camera.azimuth, camera.elevation = .40, 114, -24
    fig = plt.figure(figsize=(11,6.4))
    view = fig.add_axes([.015,.32,.55,.55])
    view.axis("off")
    image = view.imshow(np.zeros((360,620,3),dtype=np.uint8))
    title = fig.suptitle("",fontsize=13,color=INK,weight="bold")
    ax = fig.add_axes([.62,.40,.35,.43])
    x,y,line,pointer = map_view(ax,run,spin)
    graph = fig.add_axes([.09,.10,.85,.18])
    graph.plot(run["t"],np.degrees(run["goal"]),"--",color=RED,lw=2,label="Referência")
    graph.plot(run["t"],np.degrees(run["yaw"]),color=TEAL,label="MuJoCo")
    graph.set(xlim=(0,run["t"][-1]),xlabel="Tempo simulado (s)",ylabel="Yaw (°)")
    graph.legend(loc="lower right",ncol=2,fontsize=9)
    cursor = graph.axvline(0,color=INK,ls=":")
    with mj.Renderer(model,height=360,width=620) as renderer:
        def draw(k):
            data.qpos[:] = run["poses"][k]
            mj.mj_forward(model,data)
            camera.lookat[:] = [run["x"][k],run["y"][k],.084]
            renderer.update_scene(data,camera=camera)
            image.set_data(renderer.render())
            yaw = run["yaw"][k]
            line.set_data(x[:k+1],y[:k+1])
            pointer.set_offsets([[x[k],y[k]]])
            pointer.set_UVC([np.cos(yaw)],[np.sin(yaw)])
            cursor.set_xdata([run["t"][k]]*2)
            title.set_text(f'{run["t"][k]:.2f} s   •   yaw {np.degrees(yaw):+.1f}°   •   '
                           f'erro de pitch {np.degrees(run["phi"][k]):+.3f}°   •   2×')
        frames = np.searchsorted(run["t"],np.linspace(0,run["t"][-1],round(run["t"][-1]*10)+1))
        movie = FuncAnimation(fig,draw,frames=frames,interval=50,repeat=True)
        plt.close(fig)
        return movie.to_html5_video()
