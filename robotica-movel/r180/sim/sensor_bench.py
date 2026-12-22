"""Bancada do caderno 05 para coletar leituras e referência de avaliação."""

import mujoco as mj
import numpy as np

from .controller import Balance
from .model import ROOT, read_config, boxes, suspended_inertia

ref = read_config(ROOT / "r180.json")
cfg = read_config(ROOT / "etapa_a.json")
mass, center, inertia = suspended_inertia(list(boxes(ref, cfg)))
radius = ref["wheel_radius_m"]
wheels = 2 * ref["mass_estimates_kg"]["each_wheel_tire"]
origin = ref["neutral_origins_world_m"]
height = origin["trunk"][2] - origin["wheel_left"][2]
dx, dz = center[0], center[2] + height
length = np.hypot(dx, dz)
theta_eq = np.arctan2(-dx, dz)

g = cfg["gravity_m_s2"]
J = wheels * radius**2 / 2
D = np.array(
    [
        [mass + wheels + J / radius**2, mass * length],
        [mass * length, inertia[1, 1] + mass * length**2],
    ]
)
p, c = np.linalg.solve(D, [0, mass * g * length])
q, minus_d = np.linalg.solve(D, [2 / radius, -2])
d = -minus_d
Kp = (36**2 + c) / d
Kd = 2 * 0.85 * 36 / d
pd_cfg = dict(cfg, pitch_kp_Nm_rad=Kp, pitch_kd_Nm_s_rad=Kd)
Gv = (p * d + q * c) * Kp / (d * Kp - c)
tuned = dict(pd_cfg, speed_kp_rad_s_m=1.8 / Gv, speed_ki_rad_m=1 / Gv)
track = ref["track_m"]


period = cfg["pitch_period_s"]
step = cfg["timestep_s"]


def release(model, deg):
    angle = np.radians(deg)
    data = mj.MjData(model)
    data.qpos[:3] = [height * np.sin(angle), 0, radius + height * np.cos(angle)]
    data.qpos[3:7] = [np.cos(angle / 2), 0, np.sin(angle / 2), 0]
    mj.mj_forward(model, data)
    for side in ("left", "right"):
        np.testing.assert_allclose(
            data.body("wheel_" + side).xpos[[0, 2]], [0, radius], atol=1e-10
        )
    return data


speed_period = cfg["speed_period_s"]


equilibrium_deg = np.degrees(theta_eq)

vertical = np.array([-np.sin(theta_eq), 0, np.cos(theta_eq)])
Iw = wheels * (3 * radius**2 + cfg["wheel_width_m"] ** 2) / 12
Iz = (
    vertical @ inertia @ vertical
    + Iw
    + wheels * (track / 2) ** 2
    + J * (track / (2 * radius)) ** 2
)
G = track / (radius * Iz)

wn, damping = 16.0, 0.95
kp, kd = wn**2 / G, 2 * damping * wn / G


def attitude(data):
    rot = data.body("trunk").xmat.reshape(3, 3)
    pitch = np.arctan2(-rot[2, 0], np.hypot(rot[0, 0], rot[1, 0]))
    roll = np.arctan2(rot[2, 1], rot[2, 2])
    yaw = np.arctan2(rot[1, 0], rot[0, 0])
    q, w = data.qvel[4:6]
    rate = (q * np.sin(roll) + w * np.cos(roll)) / np.cos(pitch)
    return pitch, roll, yaw, rate


def trajectory(kind, duration, turn=1):
    t = np.arange(round((duration + 9) / period) + 1) * period
    s = np.clip((t - 1) / duration, 0, 1)
    u = (1 - np.cos(np.pi * s)) / 2
    du = np.pi * np.sin(np.pi * s) / (2 * duration)
    if kind == "arco":
        a = np.pi * u
        x, y = 0.22 * np.sin(a), turn * 0.22 * (1 - np.cos(a))
        psi, v, rate = turn * a, 0.22 * np.pi * du, turn * np.pi * du
    elif kind == "desvio":
        a = 2 * np.pi * u
        x, y = 0.9 * u, turn * 0.12 * (1 - np.cos(a))
        dy = turn * 0.24 * np.pi * np.sin(a)
        psi = np.arctan2(dy, 0.9)
        v = np.hypot(0.9, dy) * du
        rate = 0.9 * turn * 0.48 * np.pi**2 * np.cos(a) * du / (0.9**2 + dy**2)
    else:
        raise ValueError(kind)
    return np.column_stack((t, x, y, psi, v, rate))


def wrap(angle):
    return np.arctan2(np.sin(angle), np.cos(angle))


def guidance(row, x, y, heading, kx, look):
    _, xd, yd, psi, vd, rate = row
    ex = np.cos(heading) * (xd - x) + np.sin(heading) * (yd - y)
    ey = -np.sin(heading) * (xd - x) + np.cos(heading) * (yd - y)
    offset = np.arctan2(ey, look) * min(1.0, vd / 0.035)
    target_v = vd * np.cos(psi - heading) + kx * ex
    return np.clip(target_v, -0.18, 0.18), np.clip(offset, -0.35, 0.35)


def collect(model, route, kx=4.0, look=0.04, dt=step):
    model.opt.timestep = dt
    data = release(model, equilibrium_deg)
    mj.mj_forward(model, data)
    ctrl = Balance(tuned, theta_eq, "PI")
    previous, offset = theta_eq, 0.0
    stride, ratio = round(period / dt), round(speed_period / period)
    assert np.isclose(stride * dt, period) and np.isclose(ratio * period, speed_period)
    rows, poses, samples = [], [], []
    for i, row in enumerate(route):
        t, xd, yd, psi, vd, rate_d = row
        pitch, roll, yaw, rate = attitude(data)
        if max(abs(pitch), abs(roll)) >= np.radians(cfg["fall_angle_deg"]):
            ctrl.reset()
            data.ctrl[:] = 0
            raise RuntimeError(f"Queda em {t:.3f} s")
        x, y = (
            data.body("wheel_left").xpos[:2] + data.body("wheel_right").xpos[:2]
        ) / 2
        if i % ratio == 0:
            absolute = pitch + (data.qpos[7] + data.qpos[8]) / 2
            estimate = radius * (absolute - previous) / speed_period
            previous = absolute
            speed, offset = guidance(row, x, y, yaw, kx, look)
            ctrl.update_speed(pitch, estimate, speed)
        ctrl.update_pitch(pitch, data.qvel[4])
        delta = kp * wrap(psi + offset - yaw) + kd * (rate_d - rate)
        left, right = ctrl.allocate(delta)
        data.ctrl[:] = left, right
        samples.append(data.sensordata.copy())
        rows.append((t, x, y, yaw, pitch, roll))
        poses.append(data.qpos.copy())
        mj.mj_step(model, data, nstep=stride)
        mj.mj_forward(model, data)
    keys = "t x y yaw pitch roll".split()
    return np.array(samples), dict(zip(keys, np.array(rows).T), poses=np.array(poses))
