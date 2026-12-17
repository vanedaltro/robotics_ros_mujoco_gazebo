"""Captura simultânea dos três ensaios Ackermann em um replay MuJoCo."""
import argparse
import math
import subprocess
from pathlib import Path

import mujoco as mj
from PIL import Image, ImageDraw, ImageFont
from simular_mujoco import CASES, DURATION, SETTLE_TIME, commands, make_xml, rear_pose, relative_pose

FPS = 25
WIDTH, HEIGHT = 1200, 640
PANEL_W, PANEL_H = 384, 378
X_POS = (16, 408, 800)
PALETTE = ((157, 121, 215), (62, 207, 175), (255, 165, 98))


def main():
    arg = argparse.ArgumentParser()
    arg.add_argument("--saida", type=Path, default=Path("ep05-mujoco-replay.mp4"))
    args = arg.parse_args()
    model = mj.MjModel.from_xml_string(make_xml())
    dt = model.opt.timestep
    contexts = []
    for name, angle in CASES:
        d = mj.MjData(model)
        left, motor_l, right, motor_r = commands(math.radians(angle))
        d.ctrl[:] = (left, 0., right, 0.)
        for _ in range(round(SETTLE_TIME/dt)):
            mj.mj_step(model, d)
        mj.mj_forward(model, d)
        contexts.append((name, angle, d, rear_pose(d)))
        d.ctrl[:] = (left, motor_l, right, motor_r)

    camera = mj.MjvCamera()
    camera.lookat[:] = (.57, 0., .08)
    camera.distance = 2.15
    camera.azimuth = 92
    camera.elevation = -64
    bold = "DejaVuSans-Bold.ttf"
    regular = "DejaVuSans.ttf"
    title = ImageFont.truetype(bold, 34)
    subtitle = ImageFont.truetype(regular, 19)
    panel_title = ImageFont.truetype(bold, 24)
    pose_font = ImageFont.truetype(bold, 18)
    proc = subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                             "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}",
                             "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-crf", "19",
                             "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(args.saida)],
                            stdin=subprocess.PIPE)
    try:
        with mj.Renderer(model, height=PANEL_H, width=PANEL_W) as renderer:
            for i in range(round(DURATION*FPS)+1):
                t = i/FPS
                if i:
                    for _, _, d, _ in contexts:
                        for _ in range(round(1/(FPS*dt))):
                            mj.mj_step(model, d)
                        mj.mj_forward(model, d)
                img = Image.new("RGB", (WIDTH, HEIGHT), (10, 21, 35))
                draw = ImageDraw.Draw(img)
                draw.text((20, 15), "Direção Ackermann no MuJoCo", font=title, fill="#ffffff")
                draw.text((20, 62), "Três ensaios simulados  •  0,20 m/s nominal  •  3,00 s por ensaio", font=subtitle, fill="#b7cbe0")
                draw.text((1179, 30), f"t = {t:.2f} s".replace(".", ","), font=pose_font, fill="#ffffff", anchor="ra")
                for (name, angle, d, initial), x0, color in zip(contexts, X_POS, PALETTE):
                    renderer.update_scene(d, camera=camera)
                    img.paste(Image.fromarray(renderer.render()), (x0, 145))
                    px, py, yaw = relative_pose(initial, rear_pose(d))
                    draw.rounded_rectangle((x0, 96, x0+PANEL_W, 142), radius=7, fill="#162b40")
                    draw.text((x0+12, 106), name.title(), font=panel_title, fill=color)
                    draw.text((x0+PANEL_W-12, 110), f"δ = {angle:+d}°" if angle else "δ = 0°", font=pose_font, fill="#e6edf6", anchor="ra")
                    clean = lambda a: a if abs(a) >= .05 else 0.
                    msg = (f"x {clean(px*100):.1f} cm   y {clean(py*100):+.1f} cm   "
                           f"ψ {clean(math.degrees(yaw)):+.1f}°").replace(".", ",")
                    draw.text((x0+10, 534), msg, font=pose_font, fill="#e6edf6")
                draw.text((20, 573), "x, y e ψ medidos no centro do eixo traseiro, a partir da pose inicial.",
                          font=subtitle, fill="#aec4d9")
                draw.text((20, 604), "Imagem da simulação física.", font=subtitle, fill="#aec4d9")
                draw.text((290, 604), "● frente", font=subtitle, fill="#ffaa5f")
                draw.text((390, 604), "● referência traseira", font=subtitle, fill="#f2cf55")
                proc.stdin.write(img.tobytes())
                hold = 7 if i == 0 else (18 if i == round(DURATION*FPS) else 0)
                for _ in range(hold):
                    proc.stdin.write(img.tobytes())
    finally:
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError("Não foi possível codificar o MP4.")


if __name__ == "__main__":
    main()
