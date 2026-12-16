#!/usr/bin/env python3
"""Renderiza os modelos reais com câmera do Gazebo Harmonic, sem janela.

São vistas estáticas de referência, não capturas do watchdog atuando.
O laboratório ROS 2 e os seus modelos originais não são alterados.
"""
import argparse
import os
from pathlib import Path
import shutil
import signal
import struct
import subprocess
import tempfile
import xml.etree.ElementTree as xml

ROOT = Path(__file__).resolve().parents[1]


def command(*args, **kw):
    return subprocess.run(args, check=True, text=True, **kw)


def document(episode, temp):
    folder = next((ROOT / "episodios").glob(episode + "-*"))
    if episode in ("01", "02.5"):
        world = xml.parse(folder / "gazebo/world.sdf").getroot()
        model = world.find("world/model")
    else:
        world = xml.parse(folder / "gazebo/bancada.sdf").getroot()
        urdf = temp / "braco.urdf"
        with urdf.open("w") as output:
            command("ros2", "run", "xacro", "xacro", str(folder / "gazebo/braco.urdf.xacro"),
                    f"controllers_file:={folder / 'gazebo/controllers.yaml'}",
                    stdout=output)
        result = command("gz", "sdf", "-p", str(urdf), capture_output=True)
        model = xml.fromstring(result.stdout).find("model")
        world.find("world").append(model)

    # A câmera mostra a geometria e pose inicial, sem fingir uma medição de controle.
    # Plugins de comando e ROS são retirados só da cópia temporária de apresentação.
    for plugin in model.findall("plugin"):
        model.remove(plugin)
    node = model.find("static")
    if node is None:
        node = xml.SubElement(model, "static")
    node.text = "true"
    if episode == "12":
        for visual in model.findall(".//visual"):
            if visual.find("material") is None:
                m = xml.SubElement(visual, "material")
                color = "0.15 0.72 0.66 1" if "elo" in visual.get("name", "") else "0.90 0.54 0.16 1"
                xml.SubElement(m, "ambient").text = color
                xml.SubElement(m, "diffuse").text = color

    w = world.find("world")
    w.append(xml.fromstring("""
        <plugin filename="gz-sim-sensors-system" name="gz::sim::systems::Sensors">
          <render_engine>ogre2</render_engine>
        </plugin>
    """))
    w.append(xml.fromstring("""
        <scene>
          <ambient>0.50 0.54 0.61 1</ambient>
          <background>0.11 0.16 0.24 1</background>
          <shadows>false</shadows>
        </scene>
    """))
    w.append(xml.fromstring("""
        <model name="base_de_apresentacao">
          <static>true</static><pose>0.22 0  -0.08  0 0 0</pose>
          <link name="superficie"><visual name="superficie">
            <geometry><box><size>0.96 0.56 0.03</size></box></geometry>
            <material>
              <ambient>0.17 0.23 0.32 1</ambient><diffuse>0.22 0.30 0.42 1</diffuse>
            </material>
          </visual></link>
        </model>
    """))
    frames = temp / "frames"
    frames.mkdir()
    view = "0.52 -0.73 0.55 0 0.55 1.97" if episode == "02.5" else "0.19 -0.32 0.79  0 1.16 1.52"
    w.append(xml.fromstring(f"""
        <model name="camera_readme">
          <static>true</static><pose>{view}</pose>
          <link name="corpo">
            <sensor name="vista_readme" type="camera">
              <always_on>true</always_on><update_rate>10</update_rate>
              <topic>/captura_readme</topic>
              <camera>
                <horizontal_fov>0.92</horizontal_fov>
                <image><width>840</width><height>500</height><format>R8G8B8</format></image>
                <clip><near>0.03</near><far>7</far></clip>
                <save enabled="true"><path>{frames}</path></save>
              </camera>
            </sensor>
          </link>
        </model>
    """))
    sdf = temp / "captura.sdf"
    xml.ElementTree(world).write(sdf, encoding="utf-8", xml_declaration=True)
    return sdf, frames


def capture(episode, output):
    with tempfile.TemporaryDirectory(prefix="captura-gazebo-") as path:
        sdf, frames = document(episode, Path(path))
        command("gz", "sdf", "-k", str(sdf), timeout=30)
        env = {**os.environ, "LIBGL_ALWAYS_SOFTWARE": os.environ.get("LIBGL_ALWAYS_SOFTWARE", "1"),
               "GZ_PARTITION": f"captura-gazebo-{os.getpid()}-{episode}"}
        # Gazebo só agenda alguns sensores quando há um consumidor. A saída
        # é descartada; o PNG vem diretamente do recurso save da câmera.
        sub = subprocess.Popen(["gz", "topic", "-e", "-t", "/captura_readme"],
                               env=env, stdout=subprocess.DEVNULL, start_new_session=True)
        try:
            command("gz", "sim", "-s", "-r", "--headless-rendering", "--iterations", "2800",
                    str(sdf), timeout=100, env=env)
        finally:
            try:
                os.killpg(sub.pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
            sub.wait(timeout=5)
        pngs = sorted(frames.glob("*.png"))
        if not pngs:
            raise RuntimeError(f"Episódio {episode}: câmera não gravou imagens")
        chosen = pngs[-1]
        with chosen.open("rb") as handle:
            png_header = handle.read(24)
        if png_header[:8] != b"\x89PNG\r\n\x1a\n" or struct.unpack(">II", png_header[16:24]) != (840, 500):
            raise RuntimeError("PNG com formato ou resolução inesperados")
        dest = output / f"gazebo-ep{episode}.png"
        shutil.copyfile(chosen, dest)
        print(f"Gazebo EP{episode}: {len(pngs)} quadros; salvo {dest}")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("episodio", choices=("01", "02.5", "12", "todos"))
    p.add_argument("--saida", type=Path, required=True)
    a = p.parse_args()
    output = a.saida.resolve()
    output.mkdir(parents=True, exist_ok=True)
    for ep in ("01", "02.5", "12") if a.episodio == "todos" else (a.episodio,):
        capture(ep, output)


if __name__ == "__main__":
    main()
