"""Comparação planar: PD de inclinação vs. realimentação de quatro estados.

Os motores recebem torques iguais, em N·m POR RODA, não aceleração.
Execute: python simular_mujoco.py [--render] [--out pasta]
"""
import argparse
import csv
import math
from pathlib import Path

import mujoco as mj
import numpy as np

DT = .001
DURATION = 5
LIMIT = .7
ANGLE = 5
LEG = .12
RADIUS = .05
MODES = ("pd", "estado")
COLUMNS = ("t_s", "x_m", "vx_m_s", "pitch_deg", "pitch_rate_rad_s",
           "torque_nm_por_roda", "saturado", "rodas_em_contato")


def xml():
    legs, actuators = [], []
    for i, lateral in enumerate((.13, -.13)):
        color = ("0.16 .66 .87 1", ".92 .55 .25 1")[i]
        legs.append(f"""
        <body pos="0 {lateral} 0">
          <joint name="hip{i}" axis="0 1 0" damping=".1" armature=".003"/>
          <geom type="capsule" fromto="0 0 0 0 0 -{LEG}" size=".02" mass=".15" rgba="{color}"/>
          <body pos="0 0 -{LEG}">
            <joint name="knee{i}" axis="0 1 0" damping=".1" armature=".003"/>
            <geom type="capsule" fromto="0 0 0 0 0 -{LEG}" size=".018" mass=".12" rgba="{color}"/>
            <body pos="0 0 -{LEG}">
              <joint name="wheel{i}" axis="0 1 0" damping=".002" armature=".001"/>
              <geom name="tire{i}" type="cylinder" size="{RADIUS} .018"
                quat=".70710678 .70710678 0 0" mass=".12" rgba=".12 .15 .19 1"/>
              <geom type="sphere" pos="0 -.019 .028" size=".007" mass="0"
                contype="0" conaffinity="0" rgba="{color}"/>
            </body>
          </body>
        </body>""")
        actuators.append(f'<position joint="hip{i}" kp="100" kv="2"/>'
                         f'<position joint="knee{i}" kp="100" kv="2"/>'
                         f'<motor name="motor{i}" joint="wheel{i}" ctrllimited="true" ctrlrange="-{LIMIT} {LIMIT}"/>')
    return f"""
    <mujoco model="EP07 - duas pernas com rodas">
      <option timestep="{DT}" integrator="implicitfast"/>
      <visual><global offwidth="720" offheight="440"/></visual>
      <asset>
        <texture name="grid" type="2d" builtin="checker" width="128" height="128"
          rgb1=".28 .33 .37" rgb2=".38 .42 .45"/>
        <material name="floor" texture="grid" texrepeat="20 20" texuniform="true"/>
      </asset>
      <worldbody>
        <light pos="0 -2 4" dir="0 .4 -1" diffuse=".9 .9 .9"/>
        <geom name="ground" type="plane" size="10 10 .1" material="floor"/>
        <geom type="box" pos="0 0 .001" size=".008 .4 .0005"
          rgba="1 .78 .34 1" contype="0" conaffinity="0" mass="0"/>
        <body name="chassi" pos="0 0 .290">
          <joint name="x" type="slide" axis="1 0 0"/>
          <joint name="height" type="slide" axis="0 0 1"/>
          <joint name="pitch" axis="0 1 0"/>
          <geom type="box" size=".08 .10 .05" mass="1.4" rgba=".30 .55 .67 1"/>
          {''.join(legs)}
        </body>
      </worldbody>
      <actuator>{''.join(actuators)}</actuator>
    </mujoco>"""


def sample(model, data, mode, step):
    joint_x, pitch = data.joint("x"), data.joint("pitch")
    x, v = float(joint_x.qpos[0]), float(joint_x.qvel[0])
    theta, omega = float(pitch.qpos[0]), float(pitch.qvel[0])
    raw = 3.0 * theta + .30 * omega
    if mode == "estado":
        raw += 1.2 * x + 1.0 * v
    tau = max(-LIMIT, min(LIMIT, raw))
    ground = model.geom("ground").id
    wheel_ids = {model.geom(f"tire{i}").id for i in range(2)}
    touching = set()
    for contact in data.contact:
        pair = {int(contact.geom[0]), int(contact.geom[1])}
        if ground in pair:
            touching |= pair & wheel_ids
    return (step * DT, x, v, math.degrees(theta), omega, tau, int(tau != raw), len(touching))


def run(model, mode, angle=ANGLE, renderer=None):
    data = mj.MjData(model)
    for _ in range(500):
        mj.mj_step(model, data)
    # Inclinar eleva a roda em 2L(1−cos θ). Baixe o pivô de propósito
    # para não começar com a roda suspensa por construção do ensaio.
    data.joint("pitch").qpos[0] = theta = math.radians(angle)
    data.joint("height").qpos[0] -= 2 * LEG * (1 - math.cos(theta))
    data.qvel[:] = 0
    mj.mj_forward(model, data)
    actuators = [model.actuator(f"motor{i}").id for i in range(2)]
    rows, frames = [], []
    for step in range(round(DURATION / DT) + 1):
        # Assim posição, contato e velocidade do CSV são todos do mesmo instante.
        mj.mj_forward(model, data)
        row = sample(model, data, mode, step)
        rows.append(row)
        if renderer is not None and step % 50 == 0:
            camera = mj.MjvCamera()
            camera.lookat[:] = (.28, 0, .16)
            camera.distance = 1.17
            camera.azimuth = 104
            camera.elevation = -9
            camera.orthographic = True
            renderer.update_scene(data, camera=camera)
            frames.append((row, renderer.render().copy()))
        if step < round(DURATION / DT):
            data.ctrl[actuators] = row[5]
            mj.mj_step(model, data)
    assert np.isfinite(np.array(rows)).all()
    return rows, frames


def verify(results, angle=ANGLE):
    pd, full = (results[mode] for mode in MODES)
    assert len(pd) == len(full) == 5001
    np.testing.assert_allclose(pd[0], full[0], atol=1e-10)
    for rows in (pd, full):
        assert abs(rows[0][3] - angle) < 1e-8
        assert max(abs(row[3]) for row in rows) < 8
        assert not any(row[6] for row in rows)
        assert min(row[7] for row in rows) == 2
    assert abs(pd[-1][3]) < .3
    assert pd[-1][1] * math.copysign(1, angle) > .25
    assert pd[-1][2] * math.copysign(1, angle) > .07
    assert abs(full[-1][1]) < .001 and abs(full[-1][2]) < .001
    assert max(abs(row[1]) for row in full) < .04
    assert abs(full[-1][3]) < .03


def export_video(out, frames):
    import subprocess
    from PIL import Image, ImageDraw, ImageFont

    def get_font(size, bold=False):
        return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf", size)

    def build(i):
        canvas = Image.new("RGB", (1200, 620), "#0b1521")
        draw = ImageDraw.Draw(canvas)
        draw.text((30, 16), "Ficou em pé. Mas parou no lugar?", fill="white", font=get_font(35, True))
        draw.text((30, 66), "MuJoCo · mesma inclinação inicial de 5° · marca amarela = x inicial",
                  fill="#acbece", font=get_font(20))
        for idx, (mode, label, color) in enumerate(zip(
                MODES, ("PD só da inclinação", "Realimentação de 4 estados"), ("#ffc458", "#63ddcf"))):
            x0 = 24 + 584 * idx
            row, raw = frames[mode][i]
            draw.text((x0, 113), label, fill=color, font=get_font(25, True))
            canvas.paste(Image.fromarray(raw), (x0, 154))
            draw.rounded_rectangle((x0, 503, x0 + 568, 572), radius=10, fill="#172637")
            draw.text((x0 + 12, 514), f"x = {100*row[1]:+.2f} cm   |   v = {100*row[2]:+.2f} cm/s",
                      fill="white", font=get_font(21, True))
            draw.text((x0 + 12, 544), f"θ = {row[3]:+.2f}°    |    τ = {row[5]:+.3f} N·m por roda",
                      fill="#b3c8d9", font=get_font(17))
        draw.text((30, 587), f"t = {row[0]:.2f} s · modelo planar · sem teste em hardware",
                  fill="#acbece", font=get_font(17))
        return canvas

    path = out / "ep07-mujoco-pd-estado.mp4"
    args = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pixel_format", "rgb24",
            "-video_size", "1200x620", "-framerate", "20", "-i", "-", "-c:v", "libx264",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(path)]
    with subprocess.Popen(args, stdin=subprocess.PIPE) as proc:
        for i in range(len(frames["pd"])):
            proc.stdin.write(build(i).tobytes())
        proc.stdin.close()
        if proc.wait() != 0:
            raise RuntimeError("FFmpeg não conseguiu codificar o vídeo")
    build(-1).save(out / "ep07-mujoco-pd-estado.png")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("."))
    parser.add_argument("--render", action="store_true", help="gera MP4 e PNG; usa Pillow+FFmpeg")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    model = mj.MjModel.from_xml_string(xml())
    # Teste independente nas duas inclinações. O vídeo usa +5°.
    verify({mode: run(model, mode, -ANGLE)[0] for mode in MODES}, -ANGLE)
    frames, results = {}, {}
    renderer = mj.Renderer(model, height=344, width=568) if args.render else None
    try:
        for mode in MODES:
            results[mode], frames[mode] = run(model, mode, renderer=renderer)
    finally:
        if renderer is not None:
            renderer.close()
    verify(results)
    with (args.out / "resultado-mujoco.csv").open("w", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(("modo", *COLUMNS))
        for mode, rows in results.items():
            for row in rows[::10]:
                writer.writerow((mode, *(f"{v:.10g}" for v in row)))
            final = rows[-1]
            print(f"{mode}: x={final[1]*100:+.6f} cm; v={final[2]*100:+.6f} cm/s; "
                  f"θ={final[3]:+.6f}°; pico |x|={max(abs(row[1]) for row in rows)*100:.3f} cm; "
                  f"pico |τ|={max(abs(row[5]) for row in rows):.4f} N·m/roda")
    print(f"MuJoCo {mj.__version__}: verificações passaram para +5° e −5°. Sem saturação; ambas rodas em contato.")
    if args.render:
        export_video(args.out, frames)


if __name__ == "__main__":
    main()
