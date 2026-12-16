"""Captura da pose do exercício com o renderizador nativo do MuJoCo."""
from pathlib import Path
from math import radians
from PIL import Image
import mujoco

root = Path(__file__).resolve().parent
model = mujoco.MjModel.from_xml_path(str(root / "braco_3r.xml"))
data = mujoco.MjData(model)
data.qpos[:] = [radians(q) for q in (90, 0, 90)]
mujoco.mj_forward(model, data)
camera = mujoco.MjvCamera()
camera.lookat[:] = [0, .15, .15]
camera.distance = .89
camera.azimuth = 135
camera.elevation = -20
with mujoco.Renderer(model, height=480, width=640) as renderer:
    renderer.update_scene(data, camera=camera)
    Image.fromarray(renderer.render()).save(root / "assets" / "mujoco-3r.png")
