"""Mecanum didático: 12 roletes passivos articulados por roda."""
import argparse
import csv
import math
from pathlib import Path
import mujoco as mj

A, B = .16, .15
R_NOMINAL = .05
V, W, T, SETTLE = .20, .30, 2., .5
CASES = (("frente", V, 0., 0.), ("lateral", 0., V, 0.), ("giro", 0., 0., W))
WHEELS = ((A, B, -1), (A, -B, 1), (-A, B, 1), (-A, -B, -1))


def make_xml():
    wheels, motors = [], []
    for k,(x,y,sign) in enumerate(WHEELS):
        rollers = []
        color = ".96 .62 .20 1" if sign > 0 else ".28 .8 .76 1"
        for i in range(12):
            q = 2*math.pi*i/12
            px,pz=.046*math.cos(q),.046*math.sin(q)
            ax,az=-math.sin(q),math.cos(q)
            ay=sign
            d=.016/math.sqrt(2)
            rollers.append(f'''<body pos="{px} 0 {pz}"><joint axis="{ax} {ay} {az}" damping=".00002" armature=".00004"/>
            <geom type="capsule" size=".008" fromto="{-d*ax} {-d*ay} {-d*az} {d*ax} {d*ay} {d*az}" mass=".005" rgba="{color}" contype="2" conaffinity="0"/></body>''')
        wheels.append(f'''<body name="wheel{k}" pos="{x} {y} 0"><joint name="wheel{k}" axis="0 1 0" armature=".003"/>
        <geom type="cylinder" size=".041 .013" quat=".70710678 .70710678 0 0" mass=".07" rgba=".1 .15 .2 1" contype="0" conaffinity="0"/>
        {''.join(rollers)}</body>''')
        motors.append(f'<velocity joint="wheel{k}" kv=".7"/>')
    return f'''<mujoco><option timestep=".001" integrator="implicitfast"/>
    <asset>
      <texture type="2d" name="grid" builtin="checker" rgb1=".19 .24 .31" rgb2=".25 .32 .40" width="128" height="128"/>
      <material name="floor_grid" texture="grid" texrepeat="20 20" reflectance="0"/>
    </asset>
    <visual><headlight ambient=".45 .45 .45" diffuse=".75 .75 .75"/></visual>
    <worldbody><light pos="0 -2 3" diffuse=".9 .9 .9"/>
    <geom type="plane" size="4 4 .1" material="floor_grid" contype="1" conaffinity="3"/>
    <body name="base" pos="0 0 .056"><freejoint/>
    <geom type="box" pos="0 0 .04" size=".17 .12 .025" mass="1.5" rgba=".28 .42 .67 1"/>
    <site type="box" pos=".12 0 .065" size=".024 .038 .004" rgba=".95 .95 .97 1"/>
    {''.join(wheels)}</body></worldbody><actuator>{''.join(motors)}</actuator></mujoco>'''


def commands(vx, vy, w, radius=R_NOMINAL):
    # FE, FD, TE, TD. Ângulo dos roletes na montagem e convenção do projeto.
    return tuple((vx + roller_side*vy - math.copysign(1., y)*(A+B)*w)/radius
                 for _, y, roller_side in WHEELS)


def world_pose(d):
    p = d.body("base").xpos
    m = d.body("base").xmat.reshape(3, 3)
    return float(p[0]), float(p[1]), math.atan2(m[1, 0], m[0, 0])


def relative(before, after):
    x0, y0, a0 = before
    x, y, a = after
    dx, dy = x-x0, y-y0
    c, s = math.cos(a0), math.sin(a0)
    return c*dx+s*dy, -s*dx+c*dy, math.atan2(math.sin(a-a0), math.cos(a-a0))


def init_case(model, vx, vy, w, radius=R_NOMINAL):
    d = mj.MjData(model)
    for _ in range(round(SETTLE/model.opt.timestep)):
        mj.mj_step(model, d)
    mj.mj_forward(model, d)
    initial = world_pose(d)
    d.ctrl[:] = commands(vx, vy, w, radius)
    return d, initial


def run(csv_path, radius):
    if radius <= 0 or not math.isfinite(radius):
        raise ValueError("O raio nominal precisa ser finito e maior que zero.")
    model = mj.MjModel.from_xml_string(make_xml())
    assert model.nu == 4 and model.njnt == 1+4+48
    for i, (x, y, _) in enumerate(WHEELS):
        assert tuple(model.body(f"wheel{i}").pos) == (x, y, 0.)
    dt, rows = model.opt.timestep, []
    print(f"MuJoCo {mj.__version__}; r comando = {radius:g} m; dt={dt:g} s")
    for name, vx, vy, w in CASES:
        d, initial = init_case(model, vx, vy, w, radius)
        for i in range(round(T/dt)+1):
            if i % 10 == 0:
                mj.mj_forward(model, d)
                t = i*dt
                x, y, yaw = relative(initial, world_pose(d))
                rates = tuple(float(d.joint(f"wheel{j}").qvel[0]) for j in range(4))
                rows.append((name, t, vx*t, vy*t, w*t, x, y, yaw, *d.ctrl, *rates))
            if i < round(T/dt):
                mj.mj_step(model, d)
        command = tuple(float(a) for a in d.ctrl)
        max_rate_error = max(abs(actual-target) for actual,target in zip(rates, command))
        print(f"{name}: alvo ({vx*T:.5f}, {vy*T:.5f}, {w*T:.5f}); "
              f"mundo ({x:.5f}, {y:.5f}, {yaw:.5f}) [m,m,rad]; "
              f"erro planar={math.hypot(x-vx*T,y-vy*T):.5f} m; erro yaw={yaw-w*T:+.5f} rad; "
              f"erro instantâneo máximo nas rodas={max_rate_error:.5f} rad/s")
        if name == "frente":
            assert x > .15 and abs(y) < .08
        if name == "lateral":
            assert y > .12 and abs(x) < .08
        if name == "giro":
            assert yaw > .20 and math.hypot(x,y) < .10
    with csv_path.open("w", newline="") as f:
        out = csv.writer(f, lineterminator="\n")
        out.writerow(("caso","t_s","ideal_x_m","ideal_y_m","ideal_yaw_rad","mujoco_x_m","mujoco_y_m","mujoco_yaw_rad",
                      *(f"{kind}_{side}_rad_s" for kind in ("alvo","medido") for side in ("fe","fd","te","td"))))
        out.writerows((name,*(f"{v:.8f}" for v in values)) for name,*values in rows)
    print(f"{len(rows)} amostras. Passaram os testes qualitativos do modelo original; não são testes de exatidão.")


if __name__ == "__main__":
    arg = argparse.ArgumentParser()
    arg.add_argument("--csv", type=Path, default=Path("resultado-mujoco.csv"))
    arg.add_argument("--raio-comando", type=float, default=R_NOMINAL)
    opt = arg.parse_args()
    run(opt.csv, opt.raio_comando)
