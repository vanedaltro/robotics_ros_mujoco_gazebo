#!/usr/bin/env python3
"""Filma frente, lateral e giro com a câmera do Gazebo Harmonic: PNGs reais, MP4 e GIF."""
import argparse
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

from verificar import CASES, preparar, telemetria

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
    preparar(tmp, HERE.parent / "simuladores/mecanum.sdf")
    tree = ET.parse(tmp / "mecanum-lab.sdf")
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
    carro = world.find("./model[@name='base_mecanum']")
    for link in carro.findall("link"):
        n = link.get("name")
        for visual in link.findall("visual"):
            if n == "chassi":
                material(visual, "0.12 0.56 0.57 1", "0.13 0.66 0.60 1")
            elif n.startswith("rolete_") and n.split("_")[1] in ("0", "1"):
                material(visual, "0.65 0.36 0.09 1", "0.95 0.60 0.15 1")
            else:
                material(visual, "0.32 0.44 0.74 1", "0.40 0.54 0.91 1")

    add_xml(carro.find("./link[@name='chassi']"), """
        <visual name="marcador_frente">
          <pose>0.13 0 0.067 0 0 0</pose>
          <geometry><box><size>0.045 0.115 0.005</size></box></geometry>
          <material><ambient>0.9 0.85 0.20 1</ambient><diffuse>1 0.85 0.18 1</diffuse></material>
        </visual>
    """)
    # Marcadores sem colisão: eixos do chão +x (azul) e +y (verde).
    add_xml(world, """
        <model name="guias"><static>true</static><link name="guias">
          <visual name="eixo_x"><pose>0.35 0 0.0001 0 0 0</pose>
            <geometry><box><size>0.70 0.009 0.0002</size></box></geometry>
            <material><ambient>0.32 0.50 0.84 1</ambient><diffuse>0.42 0.60 0.94 1</diffuse></material>
          </visual>
          <visual name="eixo_y"><pose>0 0.35 0.0004 0 0 0</pose>
            <geometry><box><size>0.009 0.70 0.0002</size></box></geometry>
            <material><ambient>0.32 0.74 0.45 1</ambient><diffuse>0.42 0.84 0.55 1</diffuse></material>
          </visual>
        </link></model>
    """)

    # Vista fixa e oblíqua, câmera apontada para (0,15; 0,15; 0) m.
    add_xml(world, """
        <model name="camera_episodio06">
          <static>true</static><pose>0.55 -0.65 1.05 0 0.87 2.03</pose>
          <link name="camera">
            <sensor name="vista_mecanum" type="camera">
              <always_on>true</always_on><update_rate>20</update_rate>
              <topic>/camera_ep06</topic>
              <camera>
                <horizontal_fov>0.93</horizontal_fov>
                <image><width>960</width><height>540</height><format>R8G8B8</format></image>
                <clip><near>0.03</near><far>7</far></clip>
                <save enabled="true"><path/></save>
              </camera>
            </sensor>
          </link>
        </model>
    """)
    world.find("./model[@name='camera_episodio06']/link/sensor/camera/save/path").text = str(frame_dir)
    sdf = tmp / "camera.sdf"
    tree.write(sdf, encoding="utf-8", xml_declaration=True)
    return sdf, frame_dir

def build(out):
    subprocess.run(["cmake", "-S", HERE, "-B", out / "build", "-DCMAKE_BUILD_TYPE=Release"], check=True)
    subprocess.run(["cmake", "--build", out / "build", "--parallel"], check=True)

def capture(out, modo):
    with TemporaryDirectory(prefix="mecanum-gz-") as folder:
        sdf, frames = document(Path(folder))
        subprocess.run(["gz", "sdf", "-k", sdf], check=True, timeout=30)
        trace = out / f"camera-{modo}.csv"
        trace.unlink(missing_ok=True)
        plugin_path = str(out / "build")
        if original := os.environ.get("GZ_SIM_SYSTEM_PLUGIN_PATH"):
            plugin_path += os.pathsep + original
        env = {
            **os.environ,
            "LIBGL_ALWAYS_SOFTWARE": os.environ.get("LIBGL_ALWAYS_SOFTWARE", "1"),
            "GZ_PARTITION": f"mecanum-camera-{os.getpid()}-{modo}",
            "GZ_SIM_SYSTEM_PLUGIN_PATH": plugin_path,
            "MEC_CASO": modo,
            "MEC_CSV": str(trace),
        }
        sub = subprocess.Popen(["gz", "topic", "-e", "-t", "/camera_ep06"],
                               env=env, stdout=subprocess.DEVNULL, start_new_session=True)
        try:
            with (out / f"camera-{modo}.log").open("w") as log:
                subprocess.run(
                    ["gz", "sim", "-s", "-r", "--headless-rendering", "--iterations",
                     "2500", sdf],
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
        # A 20 quadros/s, 2,5 s produzem ~50 quadros. Não afirme duração completa
        # se o renderizador não acompanhou; confira movimento também no CSV.
        if not 45 <= len(ordered) <= 52:
            raise RuntimeError(f"Cadência de câmera inesperada: {len(ordered)} PNGs")
        hashes = set()
        for idx, frame in enumerate(ordered):
            data = frame.read_bytes()
            if data[:8] != b"\x89PNG\r\n\x1a\n" or struct.unpack(">II", data[16:24]) != (960, 540):
                raise RuntimeError(f"PNG inválido: {frame.name}")
            hashes.add(hashlib.sha256(data).digest())
            frame.rename(frames.parent / f"frame-{idx:04d}.png")
        if len(hashes) < 20:
            raise RuntimeError("Quadros do Gazebo não mostram movimento suficiente")
        pose, _, _ = telemetria(trace)
        dx, dy, yaw = pose
        if math.hypot(dx, dy) < .025 and abs(yaw) < math.radians(3):
            raise RuntimeError(f"Câmera {modo}: chassi não apresentou movimento suficiente")

        pattern = frames.parent / "frame-%04d.png"
        common = ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
                  "-framerate", "20", "-i", pattern]
        subprocess.run([*common, "-c:v", "libx264", "-pix_fmt", "yuv420p",
                        "-movflags", "+faststart", out / f"gazebo-mecanum-{modo}.mp4"], check=True)
        subprocess.run([*common, "-vf",
                        "fps=15,scale=800:-2:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse",
                        "-loop", "0", out / f"gazebo-mecanum-{modo}.gif"], check=True)
        shutil.copyfile(frames.parent / f"frame-{len(ordered)-1:04d}.png", out / f"gazebo-mecanum-{modo}.png")
        print(f"Gazebo: renderizou {len(ordered)} PNGs, {len(hashes)} distintos, 960×540; "
              f"{modo}: x={dx:.3f} m, y={dy:.3f} m, yaw={math.degrees(yaw):.2f}°.")

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--saida", type=Path, required=True)
    p.add_argument("--caso", choices=("todos", *CASES), default="todos")
    a = p.parse_args()
    out = a.saida.resolve()
    out.mkdir(parents=True, exist_ok=True)
    build(out)
    for modo in CASES if a.caso == "todos" else (a.caso,):
        capture(out, modo)

if __name__ == "__main__":
    main()

