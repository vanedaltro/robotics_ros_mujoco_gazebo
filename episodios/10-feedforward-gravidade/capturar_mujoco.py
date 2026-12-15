"""Gera a captura do README diretamente do Renderer do MuJoCo."""
from pathlib import Path

import mujoco
from PIL import Image

from feedforward import CASOS, INITIAL, simular
from lab_mujoco import modelo

ROOT = Path(__file__).resolve().parent


def main():
    case = CASOS[3]  # 40 g conhecidos pelo feedforward
    model = modelo(case.carga)
    data = mujoco.MjData(model)
    data.qpos[0] = INITIAL
    mujoco.mj_forward(model, data)

    def advance(q, v, torque):
        data.ctrl[0] = torque
        mujoco.mj_step(model, data)
        return float(data.qpos[0]), float(data.qvel[0])

    simular(case, advance)

    mujoco.mj_forward(model, data)
    # Estilo de visualização; não altera massa, geometria ou dinâmica.
    model.vis.headlight.ambient[:] = (0.55, 0.55, 0.55)
    model.vis.headlight.diffuse[:] = (0.80, 0.80, 0.80)
    for i, name in enumerate(("elo1", "elo2", "elo")):
        body = mujoco.mj_name2id(model, mujoco.mjtObj.mjOBJ_BODY, name)
        if body != -1:
            colors = ((0.24, 0.72, 1.0, 1), (0.71, 0.55, 1.0, 1))
            model.geom_rgba[model.geom_bodyid == body] = colors[i % 2]
    camera = mujoco.MjvCamera()
    camera.lookat[:] = (0.15, 0, 0)
    camera.distance = .44
    camera.azimuth = 90
    camera.elevation = -83
    with mujoco.Renderer(model, height=360, width=600) as renderer:
        renderer.update_scene(data, camera=camera)
        pixels = renderer.render()
    Image.fromarray(pixels).save(ROOT / "captura-mujoco.png", optimize=True)


if __name__ == "__main__":
    main()
