"""Ackermann em piso plano: mede chassi, sem impor pose ou velocidade."""
import argparse
import csv
import math
from pathlib import Path
import mujoco as mj

R, TRACK, WB = .05, .30, .60

def make_xml():
    bodies, actuators = [], []
    for side, y in [('left', TRACK/2), ('right', -TRACK/2)]:
        for axle, x in [('front', WB), ('back', 0)]:
            n = f'{axle}_{side}'
            tire = f'''<body name="{n}"><joint name="{n}" axis="0 1 0" damping=".005" armature=".002"/>
            <geom type="cylinder" size="{R} .016" quat=".70710678 .70710678 0 0" mass=".08" rgba=".08 .12 .18 1"/></body>'''
            swivel = (f'<joint name="steer_{side}" axis="0 0 1" damping=".1" armature=".003"/><inertial pos="0 0 0" mass=".025" diaginertia=".00001 .00001 .00001"/>'
                      if axle == 'front' else '')
            bodies.append(f'<body name="mount_{n}" pos="{x} {y} 0">{swivel}{tire}</body>')
            if axle == 'front':
                actuators.append(f'<position joint="steer_{side}" kp="12" kv=".3"/>')
            else:
                actuators.append(f'<velocity joint="{n}" kv=".7"/>')
    return f'''<mujoco><option timestep=".001" integrator="implicitfast"/>
    <asset>
      <texture type="2d" name="grid" builtin="checker" rgb1=".20 .26 .34" rgb2=".26 .33 .43" width="128" height="128"/>
      <material name="floor_grid" texture="grid" texrepeat="16 16" reflectance="0"/>
    </asset>
    <visual><headlight ambient=".45 .45 .45" diffuse=".75 .75 .75"/></visual>
    <worldbody><light pos="0 -2 3" diffuse=".9 .9 .9"/>
    <geom type="plane" size="4 4 .1" material="floor_grid"/>
    <body name="base" pos="0 0 {R+.001}"><freejoint/>
    <geom type="box" pos="{WB/2} 0 .04" size=".32 .11 .025" mass="1.5" rgba=".11 .65 .76 1"/>
    <site name="rear_center" pos="0 0 0" size=".014" rgba="1 .85 .25 1"/>
    <site name="marker_rear" pos="0 0 .07" size=".012" rgba=".95 .75 .18 1"/>
    <site name="nose" pos="{WB} 0 .07" size=".018" rgba="1 .55 .12 1"/>
    {''.join(bodies)}</body></worldbody><actuator>{''.join(actuators)}</actuator></mujoco>'''

CASES = (("reta", 0), ("esquerda", 30), ("direita", -30))
V = .2
DURATION = 3.
SETTLE_TIME = .5


def rear_pose(d):
    # Transformação do centro do eixo traseiro na referência do mundo.
    p = d.site("rear_center").xpos
    m = d.body("base").xmat.reshape(3, 3)
    return float(p[0]), float(p[1]), math.atan2(m[1, 0], m[0, 0])


def relative_pose(before, after):
    x0, y0, yaw0 = before
    x, y, yaw = after
    dx, dy = x-x0, y-y0
    c, s = math.cos(yaw0), math.sin(yaw0)
    a = yaw-yaw0
    return c*dx+s*dy, -s*dx+c*dy, math.atan2(math.sin(a), math.cos(a))


def ideal(phi, t):
    w = V*math.tan(phi)/WB
    a = w*t
    if abs(w) < 1e-12:
        return V*t, 0., 0.
    return V*math.sin(a)/w, V*(1.-math.cos(a))/w, a


def commands(phi):
    k = math.tan(phi)/WB
    left = math.atan2(WB*k, 1-k*TRACK/2)
    right = math.atan2(WB*k, 1+k*TRACK/2)
    return left, V*(1-k*TRACK/2)/R, right, V*(1+k*TRACK/2)/R


def run(csv_path, image_path):
    model = mj.MjModel.from_xml_string(make_xml())
    for label, y in (("left", TRACK/2), ("right", -TRACK/2)):
        for end, x in (("front", WB), ("back", 0)):
            b = model.body(f"mount_{end}_{label}")
            assert tuple(b.pos) == (x, y, 0.)
            wheel = model.body(f"{end}_{label}")
            assert abs(model.geom_size[wheel.geomadr[0], 0]-R) < 1e-15
    dt = model.opt.timestep
    rows, finals = [], {}
    for name, angle_deg in CASES:
        phi = math.radians(angle_deg)
        steer_left, rate_left, steer_right, rate_right = commands(phi)
        d = mj.MjData(model)
        mj.mj_forward(model, d)
        # Assente o carro parado com o esterço já nos alvos antes de contar o tempo.
        d.ctrl[:] = (steer_left, 0., steer_right, 0.)
        for _ in range(round(SETTLE_TIME/dt)):
            mj.mj_step(model, d)
        mj.mj_forward(model, d)
        initial = rear_pose(d)
        d.ctrl[:] = (steer_left, rate_left, steer_right, rate_right)
        for i in range(round(DURATION/dt)+1):
            if i%10 == 0:
                # mj_forward sincroniza xpos/xmat ao qpos depois da integração.
                mj.mj_forward(model, d)
                measured = relative_pose(initial, rear_pose(d))
                theory = ideal(phi, i*dt)
                steer = [float(d.joint("steer_"+s).qpos[0]) for s in ("left", "right")]
                rates = [float(d.joint("back_"+s).qvel[0]) for s in ("left", "right")]
                rows.append((name, i*dt, *theory, *measured, *steer, *rates))
            if i < round(DURATION/dt):
                mj.mj_step(model, d)
        error = math.hypot(measured[0]-theory[0], measured[1]-theory[1])
        yaw_err = abs(measured[2]-theory[2])
        assert error < .06 and yaw_err < math.radians(5), (name, error, yaw_err)
        assert max(abs(steer[0]-steer_left), abs(steer[1]-steer_right)) < math.radians(2)
        if name != "reta":
            assert math.copysign(1, measured[1]) == math.copysign(1, angle_deg)
        finals[name] = measured
        print(f"{name}: ideal ({theory[0]:.5f}, {theory[1]:.5f}) m, {math.degrees(theory[2]):.3f}°; "
              f"MuJoCo ({measured[0]:.5f}, {measured[1]:.5f}) m, {math.degrees(measured[2]):.3f}°; "
              f"erro planar {100*error:.2f} cm; esterço E/D {math.degrees(steer[0]):.3f}°/{math.degrees(steer[1]):.3f}°")
        if name == "esquerda" and image_path:
            from PIL import Image
            camera = mj.MjvCamera()
            camera.lookat[:] = (.80, .31, .06)
            camera.distance = 1.51
            camera.azimuth = -105
            camera.elevation = -54
            with mj.Renderer(model, height=480, width=640) as renderer:
                renderer.update_scene(d, camera=camera)
                Image.fromarray(renderer.render()).save(image_path)
    left, right = finals["esquerda"], finals["direita"]
    assert abs(left[0]-right[0]) < .006 and abs(left[1]+right[1]) < .006
    assert abs(left[2]+right[2]) < math.radians(1)
    with csv_path.open("w", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(("caso", "t_s", "ideal_x_m", "ideal_y_m", "ideal_yaw_rad",
                         "mujoco_x_m", "mujoco_y_m", "mujoco_yaw_rad",
                         "esterco_e_rad", "esterco_d_rad", "omega_e_rad_s", "omega_d_rad_s"))
        writer.writerows((name, *(f"{n:.8f}" for n in values)) for name, *values in rows)
    print(f"MuJoCo {mj.__version__}: {len(rows)} amostras, 3 casos aprovados.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", type=Path, default=Path("resultado-mujoco.csv"))
    parser.add_argument("--imagem", type=Path, help="Captura do carro na curva à esquerda; use MUJOCO_GL=egl em Linux headless.")
    args = parser.parse_args()
    run(args.csv, args.imagem)
