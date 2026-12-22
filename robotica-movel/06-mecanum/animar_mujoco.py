"""Renderiza em paralelo a física dos três casos Mecanum; não anima poses ideais."""
import argparse
import math
import subprocess
from pathlib import Path

import mujoco as mj
from PIL import Image, ImageDraw, ImageFont

from simular_mujoco import CASES, T, init_case, make_xml, relative, world_pose

FPS = 25
WIDTH, HEIGHT = 1200, 640
PW, PH = 384, 380


def number(value, signed=False):
    if abs(value) < .05:
        value = 0.
    return format(value, "+.1f" if signed else ".1f").replace(".", ",")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--saida", type=Path, default=Path("ep06-mujoco-replay.mp4"))
    ap.add_argument("--captura", type=Path, default=Path("ep06-mujoco-captura.png"))
    opts = ap.parse_args()
    model = mj.MjModel.from_xml_string(make_xml())
    lab = [init_case(model, vx, vy, w) for _, vx, vy, w in CASES]

    camera = mj.MjvCamera()
    camera.lookat[:] = (.13, .13, .03)
    camera.distance, camera.azimuth, camera.elevation = 1.52, 90, -72
    color = ("#c1a7ff", "#70e4ca", "#feba7a")
    names = ("À frente", "Para a esquerda", "Giro anti-horário")
    references = ("0,20 m/s em +x", "0,20 m/s em +y", "0,30 rad/s")
    bold = "DejaVuSans-Bold.ttf"
    plain = "DejaVuSans.ttf"
    head_font = ImageFont.truetype(bold, 34)
    caption_font = ImageFont.truetype(plain, 19)
    panel_font = ImageFont.truetype(bold, 23)
    data_font = ImageFont.truetype(bold, 17)
    with subprocess.Popen(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo",
         "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "-",
         "-an", "-c:v", "libx264", "-crf", "19", "-pix_fmt", "yuv420p",
         "-movflags", "+faststart", str(opts.saida)], stdin=subprocess.PIPE
    ) as proc, mj.Renderer(model, height=PH, width=PW) as renderer:
        for i in range(round(T*FPS)+1):
            frame = Image.new("RGB", (WIDTH, HEIGHT), "#0a1523")
            draw = ImageDraw.Draw(frame)
            draw.text((20, 19), "Mecanum no MuJoCo", font=head_font, fill="white")
            draw.text((20, 65), "Três ensaios com 48 roletes articulados e contato com o chão",
                      font=caption_font, fill="#b5cbe1")
            draw.text((1179, 28), f"t = {i/FPS:.2f} s".replace(".", ","), font=panel_font,
                      fill="white", anchor="ra")
            for n, (d, initial) in enumerate(lab):
                if i:
                    for _ in range(round(1/(FPS*model.opt.timestep))):
                        mj.mj_step(model, d)
                    mj.mj_forward(model, d)
                x0 = 16+392*n
                renderer.update_scene(d, camera=camera)
                frame.paste(Image.fromarray(renderer.render()), (x0, 143))
                draw.rounded_rectangle((x0, 99, x0+PW, 140), radius=6, fill="#192e44")
                draw.text((x0+9, 108), names[n], font=panel_font, fill=color[n])
                draw.text((x0+PW-10, 113), references[n], font=data_font, fill="#dbedff", anchor="ra")
                x, y, psi = relative(initial, world_pose(d))
                pose = f"x {number(x*100)} cm   y {number(y*100, True)} cm   ψ {number(math.degrees(psi), True)}°"
                draw.text((x0+8, 535), pose, font=data_font, fill="#f2f7ff")
            draw.text((20, 572), "Pose do centro do chassi, medida pelo simulador em relação ao começo de cada ensaio.",
                      font=caption_font, fill="#b5cbe1")
            draw.text((20, 605), "Marca branca: frente  •  Rodas da mesma cor têm o mesmo sentido de rolete",
                      font=caption_font, fill="#b5cbe1")
            if i == round(T*FPS):
                frame.save(opts.captura)
            count = 8 if i == 0 else (26 if i == round(T*FPS) else 1)
            raw = frame.tobytes()
            for _ in range(count):
                proc.stdin.write(raw)
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError("Falha ao codificar MP4.")


if __name__ == "__main__":
    main()
