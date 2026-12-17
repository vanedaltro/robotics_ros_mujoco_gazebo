#!/usr/bin/env python3
"""Filma a curva com a câmera do Gazebo Harmonic: PNGs reais, MP4 e GIF."""
import argparse
import csv
import hashlib
import math
import os
from pathlib import Path
import re
import shutil
import signal
import struct
import subprocess
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET

from verificar import preparar

HERE = Path(__file__).resolve().parent

def add_xml(world, fragment):
    world.append(ET.fromstring(fragment))

def material(visual, ambient, diffuse):
    old = visual.find("material")
    if old is not None:
        visual.remove(old)
    m = ET.SubElement(visual, "material")
    ET.SubElement(m, "ambient").text = ambient
    ET.SubElement(m, "diffuse").text = diffuse

def document(tmp):
    preparar(tmp, HERE.parent / "simuladores/ackermann.sdf")
    tree = ET.parse(tmp / "ackermann-lab.sdf")
    world = tree.find("world")
    frame_dir = tmp / "frames"
    frame_dir.mkdir()

    add_xml(world, """
        <plugin filename="gz-sim-sensors-system" name="gz::sim::systems::Sensors">
          <render_engine>ogre2</render_engine>
        </plugin>
    """)
    add_xml(world, """
        <scene><ambient>0.57 0.58 0.65 1</ambient>
          <background>0.11 0.16 0.24 1</background><shadows>false</shadows>
        </scene>
    """)
    add_xml(world, """
        <light name="luz" type="directional">
          <cast_shadows>false</cast_shadows><diffuse>0.85 0.88 0.95 1</diffuse>
          <specular>0.1 0.1 0.1 1</specular><direction>-0.3 0.4 -0.8</direction>
        </light>
    """)
    material(world.find("./model[@name='piso']/link/visual"),
             "0.14 0.18 0.24 1", "0.18 0.23 0.31 1")
    carro = world.find("./model[@name='base_ackermann']")
    for link in carro.findall("link"):
        n = link.get("name")
        for visual in link.findall("visual"):
            if n == "chassi":
                material(visual, "0.12 0.56 0.57 1", "0.13 0.66 0.60 1")
            elif n.startswith("dianteira"):
                material(visual, "0.65 0.36 0.09 1", "0.95 0.60 0.15 1")
            else:
                material(visual, "0.32 0.44 0.74 1", "0.40 0.54 0.91 1")

    # Vista fixa e oblíqua, câmera apontada para (0,54; 0,08; 0) m.
    add_xml(world, """
        <model name="camera_episodio05">
          <static>true</static><pose>1.17 -1.19 1.66 0 0.87 2.03</pose>
          <link name="camera">
            <sensor name="vista_ackermann" type="camera">
              <always_on>true</always_on><update_rate>20</update_rate>
              <topic>/camera_ep05</topic>
              <camera>
                <horizontal_fov>0.80</horizontal_fov>
                <image><width>960</width><height>540</height><format>R8G8B8</format></image>
                <clip><near>0.03</near><far>7</far></clip>
                <save enabled="true"><path/></save>
              </camera>
            </sensor>
          </link>
        </model>
    """)
    world.find("./model[@name='camera_episodio05']/link/sensor/camera/save/path").text = str(frame_dir)
    sdf = tmp / "camera.sdf"
    tree.write(sdf, encoding="utf-8", xml_declaration=True)
    return sdf, frame_dir

def capture(out):
    subprocess.run(["cmake", "-S", HERE, "-B", out / "build", "-DCMAKE_BUILD_TYPE=Release"], check=True)
    subprocess.run(["cmake", "--build", out / "build", "--parallel"], check=True)
    with TemporaryDirectory(prefix="ackermann-gz-") as folder:
        sdf, frames = document(Path(folder))
        subprocess.run(["gz", "sdf", "-k", sdf], check=True, timeout=30)
        trace = out / "camera-curva.csv"
        trace.unlink(missing_ok=True)
        plugin_path = str(out / "build")
        if original := os.environ.get("GZ_SIM_SYSTEM_PLUGIN_PATH"):
            plugin_path += os.pathsep + original
        env = {
            **os.environ,
            "LIBGL_ALWAYS_SOFTWARE": os.environ.get("LIBGL_ALWAYS_SOFTWARE", "1"),
            "GZ_PARTITION": f"ackermann-camera-{os.getpid()}",
            "GZ_SIM_SYSTEM_PLUGIN_PATH": plugin_path,
            "ACK_CASO": "curva",
            "ACK_CSV": str(trace),
        }
        sub = subprocess.Popen(["gz", "topic", "-e", "-t", "/camera_ep05"],
                               env=env, stdout=subprocess.DEVNULL, start_new_session=True)
        try:
            with (out / "camera.log").open("w") as log:
                subprocess.run(
                    ["gz", "sim", "-s", "-r", "--headless-rendering", "--iterations",
                     "3500", sdf],
                    check=True, env=env, timeout=140, stdout=log, stderr=subprocess.STDOUT,
                )
        finally:
            try:
                os.killpg(sub.pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
            sub.wait(timeout=5)

        ordered = sorted(frames.glob("*.png"),
                         key=lambda f: int(re.search(r"(\d+)$", f.stem).group(1)))
        # A 20 quadros/s, 3,5 s produzem ~70 quadros. Não afirme duração completa
        # se o renderizador não acompanhou; confira movimento também no CSV.
        if not 65 <= len(ordered) <= 72:
            raise RuntimeError(f"Cadência de câmera inesperada: {len(ordered)} PNGs")
        hashes = set()
        for idx, frame in enumerate(ordered):
            data = frame.read_bytes()
            if data[:8] != b"\x89PNG\r\n\x1a\n" or struct.unpack(">II", data[16:24]) != (960, 540):
                raise RuntimeError(f"PNG inválido: {frame.name}")
            hashes.add(hashlib.sha256(data).digest())
            frame.rename(frames.parent / f"frame-{idx:04d}.png")
        if len(hashes) < 30:
            raise RuntimeError("Quadros do Gazebo não mostram movimento suficiente")
        with trace.open(newline="") as stream:
            first, *_, last = list(csv.DictReader(stream))
        dx, dy = [float(last[k]) - float(first[k]) for k in ("x_m", "y_m")]
        yaw = abs(math.remainder(float(last["yaw_rad"]) - float(first["yaw_rad"]), math.tau))
        if not (.4 < math.hypot(dx, dy) < .8 and .3 < yaw < .85):
            raise RuntimeError("A câmera não acompanhou uma curva física de tamanho esperado")

        pattern = frames.parent / "frame-%04d.png"
        common = ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
                  "-framerate", "20", "-i", pattern]
        subprocess.run([*common, "-c:v", "libx264", "-pix_fmt", "yuv420p",
                        "-movflags", "+faststart", out / "gazebo-ackermann-curva.mp4"], check=True)
        subprocess.run([*common, "-vf",
                        "fps=15,scale=800:-2:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse",
                        "-loop", "0", out / "gazebo-ackermann-curva.gif"], check=True)
        shutil.copyfile(frames.parent / f"frame-{len(ordered)-1:04d}.png", out / "gazebo-ackermann-na-curva.png")
        print(f"Gazebo: renderizou {len(ordered)} PNGs, {len(hashes)} distintos, 960×540; "
              f"curva medida: {math.hypot(dx,dy):.3f} m e {math.degrees(yaw):.2f}°.")

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--saida", type=Path, required=True)
    out = p.parse_args().saida.resolve()
    out.mkdir(parents=True, exist_ok=True)
    capture(out)

if __name__ == "__main__":
    main()
