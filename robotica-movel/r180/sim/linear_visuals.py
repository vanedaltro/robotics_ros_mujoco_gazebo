"""Vistas laterais e animações didáticas do segundo caderno, em milímetros."""
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
from matplotlib.patches import Arc, Circle
from matplotlib.transforms import Affine2D

from .diagram import INK, RED, TEAL, BLUE, point, label


def scene(ax, title, bounds=(-105, 105)):
    ax.set(xlim=bounds, ylim=(-13, 199), aspect="equal")
    ax.set_title(title, color=INK, fontsize=12, weight="bold")
    ax.axis("off")
    ax.plot(bounds, [0, 0], color=INK, lw=1)
    ax.text(bounds[1]-3, -10, "+X →", ha="right", color=INK)


def robot(ax, image, radius, angle):
    transform = Affine2D().rotate_around(0, radius, -angle) + ax.transData
    return ax.imshow(image, extent=(-100,100,-10,190), transform=transform, alpha=.65)


def pendulum(ax, radius, length, phi):
    gx, gz = length*np.sin(phi), radius+length*np.cos(phi)
    ax.add_patch(Circle((0, radius), radius, ec=TEAL, fc="#e0f2f0", lw=2))
    ax.plot([0,0],[radius,180],":",color=INK)
    ax.plot([0,gx],[radius,gz],color=BLUE,lw=3)
    ax.add_patch(Arc((0,radius), length, length, theta1=90-np.degrees(phi),
                     theta2=90, color=TEAL, lw=2))
    ax.text(10, radius+.61*length, r"$\phi$", ha="center", color=TEAL, fontsize=14)
    ax.plot([0,gx,gx],[gz,gz,radius],":",color=INK)
    point(ax, 0, radius, TEAL)
    point(ax, gx, gz, RED)
    label(ax,(gx,gz),(48,141),"$G$  •  $m,I$", RED)
    label(ax,(0,radius),(-94,40),"$E$  •  $M,J$", TEAL)
    label(ax, (gx*.47, radius+.47*(gz-radius)), (-31, radius+51), r"$\ell$", BLUE)
    ax.text(gx/2, gz+6, "$h$", ha="center", color=INK)
    ax.text(gx+6, (gz+radius)/2, "$z$", color=INK)
    ax.text(-6, 9, "$r$", color=TEAL)
    ax.plot([0,0],[0,radius],color=TEAL)


def reduction(image, r, length, eq):
    fig, (a, b) = plt.subplots(1,2,figsize=(9,4.4),layout="constrained")
    phi = np.radians(24)
    scene(a,"R180  •  pernas travadas")
    scene(b,"Modelo plano  •  mesma pose")
    robot(a,image,r,phi+eq)
    gx, gz = length*np.sin(phi), r+length*np.cos(phi)
    a.plot([0,0],[r,180],":",color=INK)
    a.plot([0,gx],[r,gz],color=BLUE,lw=3)
    point(a,0,r,TEAL)
    point(a,gx,gz,RED)
    label(a,(0,r),(-96,24),"Eixo E",TEAL)
    label(a,(gx,gz),(-96,126),"Centro G",RED)
    pendulum(b,r,length,phi)
    return fig


def zeros(image, r, length, eq):
    fig, axes = plt.subplots(1,3,figsize=(12,4.2),layout="constrained")
    for ax, angle, title, color in zip(axes[:2], (0,eq), ("Zero do CAD","Zero do erro"), (RED,TEAL)):
        scene(ax,title)
        robot(ax,image,r,angle)
        gx, gz = length*np.sin(angle-eq), r+length*np.cos(angle-eq)
        ax.plot([0,0],[r,181],"--",color=INK,lw=1)
        ax.plot([0,gx],[r,gz],color=color,lw=2)
        point(ax,gx,gz,color)
        point(ax,0,r,INK)
        label(ax,(gx,gz),(-86,115),"G",color)
        label(ax,(0,r),(-86,31),"E",INK)
        ax.text(0,184,f"θ = {np.degrees(angle):.3f}°   |   φ = {np.degrees(angle-eq):.3f}°",
                ha="center",color=color,weight="bold")
    ax = axes[2]
    ax.set_title("Ampliação horizontal em G",color=INK,weight="bold",fontsize=12)
    theta = np.linspace(-1,3.5,180)
    offset = length*np.sin(np.radians(theta)-eq)
    ax.plot(theta,offset,color=BLUE,lw=2)
    ax.axhline(0,color=INK,ls=":")
    ax.axvline(0,color=RED,ls=":")
    ax.axvline(np.degrees(eq),color=TEAL,ls=":")
    for angle, color in [(0,RED),(eq,TEAL)]:
        value = length*np.sin(angle-eq)
        point(ax,np.degrees(angle),value,color)
        ax.annotate(f"{value:.2f} mm", (np.degrees(angle),value), xytext=(6,-17),
                    textcoords="offset points",color=color,weight="bold")
    ax.set(xlabel="Pitch do tronco θ (°)",ylabel="G à frente de E, h (mm)",box_aspect=.94)
    return fig


def video(fig, draw, frames):
    movie = FuncAnimation(fig,draw,frames=frames,interval=50,repeat=True)
    plt.close(fig)
    return movie.to_html5_video()


def tangent_video(image, r, length, eq):
    fig, (a,b) = plt.subplots(1,2,figsize=(10,4.6))
    fig.subplots_adjust(left=.01,right=.97,top=.82,bottom=.16,wspace=.24)
    scene(a,"Braço horizontal do peso",(-147,147))
    body = robot(a,image,r,eq)
    a.plot([0,0],[r,185],":",color=INK)
    point(a,0,r,INK)
    a.text(-12,r-5,"E",color=INK)
    rod, = a.plot([],[],color=INK,lw=2)
    arm, = a.plot([],[],"o-",color=TEAL,lw=3)
    approx, = a.plot([],[],"x",color=RED,ms=10,mew=2)
    angles = np.linspace(-60,60,241)
    b.plot(angles,length*np.sin(np.radians(angles)),color=TEAL,lw=2,label="Exato   ℓ sen φ")
    b.plot(angles,length*np.radians(angles),"--",color=RED,label="Linear   ℓφ")
    b.axvspan(-6,6,color="#e0f2f0")
    b.set(xlabel="Erro angular φ (°)",ylabel="Braço h (mm)",xlim=(-60,60),ylim=(-92,92))
    b.legend(loc="upper left",fontsize=9)
    line = b.axvline(0,color=INK,ls=":")
    exact, = b.plot([],[],"o",color=TEAL)
    tangent, = b.plot([],[],"x",color=RED,ms=9,mew=2)
    caption = fig.suptitle("",weight="bold",color=INK)

    def draw(deg):
        phi = np.radians(deg)
        h, z = length*np.sin(phi), r+length*np.cos(phi)
        body.set_transform(Affine2D().rotate_around(0,r,-phi-eq)+a.transData)
        rod.set_data([0,h],[r,z])
        arm.set_data([0,h],[z,z])
        approx.set_data([length*phi],[z])
        line.set_xdata([deg,deg])
        exact.set_data([deg],[h])
        tangent.set_data([deg],[length*phi])
        caption.set_text(f"φ = {deg:+.1f}°     •     diferença no braço = {abs(h-length*phi):.3f} mm")

    frames = np.r_[6*np.sin(np.linspace(0,2*np.pi,50)),55*np.sin(np.linspace(0,2*np.pi,100))]
    return video(fig,draw,frames)


def fall_video(t, exact, linear, r, length):
    fig,(a,b) = plt.subplots(1,2,figsize=(10,4.5))
    fig.subplots_adjust(left=.02,right=.97,bottom=.16,top=.81,wspace=.18)
    scene(a,"Eixo móvel e centro de massa")
    a.set_ylim(-13,140)
    b.set(xlabel="Tempo (ms)",ylabel="Erro angular φ (°)",xlim=(0,1000*t[-1]),
          ylim=(0,1.08*np.degrees(max(exact[2].max(),linear[2].max()))))
    caption = fig.suptitle("",color=INK,weight="bold")
    artists = []
    for trace,color,style,name in [(exact,TEAL,"-","Não linear"),(linear,RED,"--","Linear")]:
        tire = Circle((0,r),r,fill=False,ec=color,ls=style,lw=2)
        a.add_patch(tire)
        rod, = a.plot([],[],style,color=color,marker="o",lw=2)
        curve, = b.plot([],[],style,color=color,label=name,lw=2)
        artists.append((trace,tire,rod,curve))
    b.legend(loc="upper left")

    def draw(i):
        for trace,tire,rod,curve in artists:
            x,phi = 1000*trace[0,i], trace[2,i]
            tire.center = (x,r)
            rod.set_data([x,x+length*np.sin(phi)],[r,r+length*np.cos(phi)])
            curve.set_data(1000*t[:i+1],np.degrees(trace[2,:i+1]))
        gap = abs(np.degrees(exact[2,i]-linear[2,i]))
        caption.set_text(f"Queda livre   •   {1000*t[i]:.0f} ms   •   diferença angular {gap:.2f}°")

    return video(fig,draw,[*range(len(t)), *([len(t)-1]*20)])
