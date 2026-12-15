"""Gera a captura do laboratório com o Renderer do MuJoCo."""
from pathlib import Path
import struct
import zlib

import mujoco
import numpy as np

HERE = Path(__file__).resolve().parent


def save_capture(model, data):
    """Renderiza o estado atual; salva PNG RGB sem dependências de imagem."""
    mujoco.mj_forward(model, data)
    camera = mujoco.MjvCamera()
    camera.lookat[:] = (.15, 0, 0)
    camera.azimuth, camera.elevation, camera.distance = (90, -79, .45)
    # Cor e marcadores só para a captura: não alteram a dinâmica.
    model.geom_rgba[0] = (.12, .80, .90, 1)
    with mujoco.Renderer(model, width=560, height=340) as renderer:
        renderer.update_scene(data, camera=camera)
        shoulder = data.xanchor[0]
        tip = shoulder + data.xmat[1].reshape(3, 3) @ np.array((.30, 0, 0))
        scene = renderer.scene
        for point, radius, rgba in ((shoulder, .022, (.95, .55, .16, 1)),
                                    (tip, .018, (.98, .80, .32, 1))):
            mujoco.mjv_initGeom(scene.geoms[scene.ngeom], mujoco.mjtGeom.mjGEOM_SPHERE,
                              np.full(3, radius), point, np.eye(3).ravel(), np.array(rgba))
            scene.ngeom += 1
        pixels = renderer.render()
    assert pixels.shape == (340, 560, 3) and np.ptp(pixels) > 0
    raw = b"".join(b"\x00" + row.tobytes() for row in pixels)
    def chunk(kind, payload):
        return struct.pack(">I", len(payload)) + kind + payload + struct.pack(">I", zlib.crc32(kind + payload))
    path = HERE / "figuras" / "mujoco-captura.png"
    path.write_bytes(b"\x89PNG\r\n\x1a\n" +
                     chunk(b"IHDR", struct.pack(">IIBBBBB", 560, 340, 8, 2, 0, 0, 0)) +
                     chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))
    print(f"MuJoCo {mujoco.__version__}; q={data.qpos[0]:.6f} rad; t={data.time:.3f} s; {path}")

def main():
    from mpc import MPC, SCENARIOS, rollout

    model = mujoco.MjModel.from_xml_path(str(HERE / "braco.xml"))
    data = mujoco.MjData(model)
    def advance(q, w, torque):
        data.qpos[0], data.qvel[0], data.ctrl[0] = q, w, torque
        mujoco.mj_step(model, data)
        return float(data.qpos[0]), float(data.qvel[0])

    name, impulse = next((name, impulse) for name, impulse in SCENARIOS if impulse > 0)
    rollout(MPC(), impulse, advance, n=45)
    print(f"Cenário {name}, controle MPC após impulso")
    save_capture(model, data)


if __name__ == "__main__":
    main()
