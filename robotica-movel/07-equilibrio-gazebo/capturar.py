#!/usr/bin/env python3
"""Captura do sensor do Gazebo (não animação reconstruída de CSV)."""
import argparse
import hashlib
from math import pi, atan2
import os
from pathlib import Path
import re
import shutil
import signal
import struct
import subprocess
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET

from modelo import sdf
from verificar import abrir, resumo

HERE = Path(__file__).resolve().parent
FPS = 15
W, H = 720, 480


def documento(tmp):
    root = ET.fromstring(sdf())
    world = root.find("world")
    frames = tmp / "originais"
    frames.mkdir()
    world.append(ET.fromstring("""
      <plugin filename="gz-sim-sensors-system" name="gz::sim::systems::Sensors">
        <render_engine>ogre2</render_engine>
      </plugin>
    """))
    world.append(ET.fromstring("""
      <scene><ambient>0.57 0.59 0.68 1</ambient>
        <background>0.10 0.15 0.23 1</background><shadows>false</shadows>
      </scene>
    """))
    piso = world.find("./model[@name='chao']/link/visual/material")
    piso.find("ambient").text = ".18 .23 .32 1"
    piso.find("diffuse").text = ".18 .23 .32 1"
    camera = ET.fromstring(f"""
      <model name="camera_ep07"><static>true</static>
        <pose>0.36 -1.25 .45 0 {atan2(.30, 1.25)} {pi/2}</pose>
        <link name="camera">
          <sensor name="vista_lateral" type="camera">
            <always_on>true</always_on><update_rate>{FPS}</update_rate><topic>/camera_ep07</topic>
            <camera><horizontal_fov>1.10</horizontal_fov>
              <image><width>{W}</width><height>{H}</height><format>R8G8B8</format></image>
              <clip><near>.05</near><far>8</far></clip>
              <save enabled="true"><path/></save>
            </camera>
          </sensor>
        </link>
      </model>
    """)
    camera.find("./link/sensor/camera/save/path").text = str(frames)
    world.append(camera)

    markers = ET.fromstring('<model name="regua"><static>true</static><link name="marcas"/></model>')
    for i in range(-4, 12):
        color = ".88 .72 .20 1" if i == 0 else ".29 .43 .63 1"
        markers.find("link").append(ET.fromstring(f"""
          <visual name="marca_{i}"><pose>{i/10} 0 .001 0 0 0</pose>
            <geometry><box><size>.006 .42 .002</size></box></geometry>
            <material><ambient>{color}</ambient><diffuse>{color}</diffuse></material>
          </visual>
        """))
    world.append(markers)
    dest = tmp / "camera.sdf"
    ET.ElementTree(root).write(dest, encoding="utf-8", xml_declaration=True)
    return dest, frames


def gravar(out, modo):
    with TemporaryDirectory(prefix="camera-ep07-") as folder:
        path = Path(folder)
        model, frames = documento(path)
        trace = out / f"camera-{modo}.csv"
        trace.unlink(missing_ok=True)
        plugins = str(out / "build")
        extra = os.getenv("GZ_SIM_SYSTEM_PLUGIN_PATH")
        if extra:
            plugins += os.pathsep + extra
        env = {
            **os.environ,
            "LIBGL_ALWAYS_SOFTWARE": os.getenv("LIBGL_ALWAYS_SOFTWARE", "1"),
            "GZ_PARTITION": f"cam_ep07_{os.getpid()}_{modo}",
            "GZ_SIM_SYSTEM_PLUGIN_PATH": plugins,
            "EP07_CASO": modo,
            "EP07_CSV": str(trace),
        }
        subprocess.run(["gz", "sdf", "-k", model], check=True, timeout=30)
        sub = subprocess.Popen(["gz", "topic", "-e", "-t", "/camera_ep07"], env=env,
                               stdout=subprocess.DEVNULL, start_new_session=True)
        try:
            with (out / f"camera-{modo}.log").open("w") as log:
                subprocess.run(
                    ["gz", "sim", "-s", "-r", "--headless-rendering", "--iterations",
                     "5000", model], check=True, env=env, timeout=160,
                    stdout=log, stderr=subprocess.STDOUT,
                )
        finally:
            try:
                os.killpg(sub.pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
            sub.wait(timeout=5)
        measurement = resumo(abrir(trace), modo)
        sequence = sorted(frames.glob("*.png"),
                          key=lambda f: int(re.search(r"(\d+)$", f.stem).group(1)))
        if not 66 <= len(sequence) <= 77:
            raise ValueError(f"Cadência incompleta: {len(sequence)} PNGs em {modo}")
        hashes = set()
        for idx, file in enumerate(sequence):
            data = file.read_bytes()
            if data[:8] != b"\x89PNG\r\n\x1a\n" or struct.unpack(">II", data[16:24]) != (W, H):
                raise ValueError(f"Imagem do sensor inválida: {file.name}")
            hashes.add(hashlib.sha256(data).digest())
            file.rename(path / f"quadro-{idx:04d}.png")
        if len(hashes) < 12:
            raise ValueError(f"Câmera sem movimento mensurável: {len(hashes)} PNGs distintos")
        tag = "PD: angulo e velocidade angular" if modo == "pd" else "LQR: posicao, velocidade, angulo e taxa"
        label = tag.replace(":", r"\:")
        overlay = f"drawtext=text='{label}':fontcolor=white:fontsize=21:x=16:y=16:box=1:boxcolor=0x101827@0.85:boxborderw=8"
        subprocess.run(
            ["ffmpeg", "-nostdin", "-v", "error", "-y", "-threads", "1", "-filter_threads", "1",
             "-framerate", str(FPS), "-i", path / "quadro-%04d.png", "-vf", overlay,
             "-c:v", "libx264", "-pix_fmt", "yuv420p", out / f"gazebo-ep07-{modo}.mp4"],
            check=True,
        )
        shutil.copyfile(path / f"quadro-{len(sequence)-1:04d}.png",
                        out / f"gazebo-ep07-{modo}.png")
        print(f"{modo}: {len(sequence)} PNGs ({len(hashes)} distintos); "
              f"x final={measurement['deslocamento_m']:+.4f} m")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--saida", type=Path, required=True)
    out = p.parse_args().saida.resolve()
    out.mkdir(parents=True, exist_ok=True)
    subprocess.run(["cmake", "-S", HERE, "-B", out / "build",
                    "-DCMAKE_BUILD_TYPE=Release"], check=True)
    subprocess.run(["cmake", "--build", out / "build", "--parallel"], check=True)
    for modo in ("pd", "lqr"):
        gravar(out, modo)
    args = [
        "ffmpeg", "-nostdin", "-v", "error", "-y", "-filter_complex_threads", "1",
        "-i", out / "gazebo-ep07-pd.mp4", "-i", out / "gazebo-ep07-lqr.mp4",
        "-filter_complex", "[0:v][1:v]hstack=inputs=2[ambos]", "-map", "[ambos]",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        out / "gazebo-ep07-pd-lqr.mp4",
    ]
    subprocess.run(args, check=True)
    subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-y", "-threads", "1", "-filter_threads", "1",
         "-i", out / "gazebo-ep07-pd-lqr.mp4", "-vf",
         "fps=12,scale=1040:-2:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse",
         "-loop", "0", out / "gazebo-ep07-pd-lqr.gif"], check=True,
    )


if __name__ == "__main__":
    main()
