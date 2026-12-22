"""Ensaios e vídeos do caderno 17: pernas articuladas com LQR."""

from math import atan2

import matplotlib.pyplot as plt
import mujoco as mj
import numpy as np
from matplotlib.animation import FuncAnimation

from .diagram import INK, RED
from .legs import EFFORT, SAFE, HIGH, Legs, Schedule, leg_xml, length_for, shin_for
from .rl_env import LIMIT
from .sensor_bench import period, radius, step

KEYS = "t x wheel_x pitch lean torque command hip length gap servo contacts".split()


def pitch_of(data):
    w, x, y, z = data.qpos[3:7]
    return atan2(2 * (w * y - x * z), 1 - 2 * (x * x + y * y))


def fixed(q):
    return lambda t: q


def flexion(start=SAFE, end=HIGH, cycle=6.0, wait=1.0):
    """Vai e volta suave do servo entre duas poses."""
    return lambda t: (start + end) / 2 + (start - end) / 2 * np.cos(2 * np.pi * max(t - wait, 0) / cycle)


def trial(program, duration, tilt=0.0, effort=EFFORT, scheduled=True, control=True, dt=step):
    """Simula o robô articulado em linha reta. scheduled=False usa o LQR da pose neutra em qualquer altura."""
    model = mj.MjModel.from_xml_string(leg_xml())
    model.opt.timestep = dt
    data, legs = mj.MjData(model), Legs(model)
    schedule = Schedule(legs, effort=effort)
    q = program(0.0)
    legs.place(data, q, schedule(length_for(q))[1] + tilt)
    first = previous = None
    rows, poses = [], []
    for k in range(round(duration / period)):
        t, q = k * period, program(k * period)
        pitch = pitch_of(data)
        gain, equilibrium = schedule(length_for(q if scheduled else 0.0))
        angle = pitch + shin_for(q) + np.mean(data.qpos[legs.wheel])
        if first is None:
            first = previous = angle
        state = [radius * (angle - first), radius * (angle - previous) / period, pitch - equilibrium, data.qvel[4]]
        previous = angle
        torque = float(np.clip(-gain @ state, -LIMIT, LIMIT)) if control else 0.0
        data.ctrl[:] = torque, torque, q, q
        mj.mj_step(model, data, nstep=round(period / dt))
        rows.append([t, state[0], np.mean(data.xpos[legs.wheel_body][:, 0]), pitch, pitch - equilibrium, torque, q,
                     data.qpos[legs.hip[0]], np.mean(legs.length(data)), max(legs.gap(data)),
                     abs(data.actuator_force[2:]).max(), data.ncon])
        poses.append(data.qpos.copy())
        if abs(pitch) > np.radians(35):
            break
    log = dict(zip(KEYS, np.array(rows).T), poses=np.array(poses))
    return dict(log, fell=abs(pitch) > np.radians(35))


def film(shots, stride=8, side=False, title=""):
    """Um painel do MuJoCo por item de shots = [(nome, ensaio, função que descreve o instante)]."""
    fig, axes = plt.subplots(1, len(shots), figsize=(5.4 * len(shots), 4.1), layout="constrained", squeeze=False)
    model = mj.MjModel.from_xml_string(leg_xml(cad=True))
    data, trunk = mj.MjData(model), model.body("trunk").id
    renderer, camera = mj.Renderer(model, height=360, width=480), mj.MjvCamera()
    mj.mjv_defaultFreeCamera(model, camera)
    camera.distance, camera.azimuth, camera.elevation = (0.42, 90, -4) if side else (0.5, 125, -14)
    images = [ax.imshow(np.zeros((360, 480, 3), dtype=np.uint8)) for ax in axes[0]]
    for ax in axes[0]:
        ax.axis("off")
    longest = max((run["t"] for _, run, _ in shots), key=len)

    def draw(i):
        fig.suptitle(f"{title}t = {longest[i]:.2f} s", color=INK)
        for ax, image, (name, run, describe) in zip(axes[0], images, shots):
            k = min(i, len(run["t"]) - 1)
            data.qpos[:] = run["poses"][k]
            mj.mj_forward(model, data)
            camera.lookat[:] = data.xpos[trunk][0], data.xpos[trunk][1], 0.085
            renderer.update_scene(data, camera=camera)
            image.set_data(renderer.render())
            fallen = run["fell"] and k == len(run["t"]) - 1
            ax.set_title(f"{name} • {'caiu' if fallen else describe(run, k)}", color=RED if fallen else INK, fontsize=11)

    video = FuncAnimation(fig, draw, frames=range(0, len(longest), stride), interval=4 * stride)
    plt.close(fig)
    try:
        return video.to_html5_video()
    finally:
        renderer.close()
