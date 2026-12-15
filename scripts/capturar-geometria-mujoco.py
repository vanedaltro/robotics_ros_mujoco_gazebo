"""Gera as capturas dos episódios 1 a 5 com o Renderer do MuJoCo."""
import csv
import math
import struct
import sys
import zlib
from pathlib import Path

import mujoco
import numpy as np

EPISODIOS = Path(__file__).resolve().parents[1] / "episodios"
MODELO = EPISODIOS / "01-elos-e-juntas/python/arm.xml"


def salvar_png(caminho, rgb):
    """Codifica os pixels RGB do MuJoCo sem depender do Pillow."""
    altura, largura, _ = rgb.shape

    def bloco(tipo, dados):
        return struct.pack(">I", len(dados)) + tipo + dados + struct.pack(
            ">I", zlib.crc32(tipo + dados)
        )

    linhas = b"".join(b"\0" + linha.tobytes() for linha in rgb)
    caminho.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + bloco(b"IHDR", struct.pack(">IIBBBBB", largura, altura, 8, 2, 0, 0, 0))
        + bloco(b"IDAT", zlib.compress(linhas))
        + bloco(b"IEND", b"")
    )


def capturar(episodio, poses, centro, elevacao, *, mostrar_frame=False, alvo=None):
    modelo = mujoco.MjModel.from_xml_path(str(MODELO))
    # Ajustes apenas de visualização: nenhuma massa, junta ou geometria muda.
    modelo.geom_rgba[:] = [[.28, .68, .95, 1], [.40, .92, .77, 1]]
    modelo.vis.headlight.ambient[:] = [.45, .45, .45]
    modelo.vis.headlight.diffuse[:] = [.75, .75, .75]
    dados = mujoco.MjData(modelo)
    camera = mujoco.MjvCamera()
    camera.type = mujoco.mjtCamera.mjCAMERA_FREE
    camera.lookat[:] = [*centro, 0]
    camera.azimuth = 90
    camera.elevation = elevacao
    camera.distance = 0.92
    opcoes = mujoco.MjvOption()
    if mostrar_frame:
        opcoes.frame = mujoco.mjtFrame.mjFRAME_SITE
    quadros = []
    with mujoco.Renderer(modelo, height=350, width=350) as renderer:
        for q1, q2 in poses:
            dados.joint("ombro").qpos[0] = q1
            dados.joint("cotovelo").qpos[0] = q2
            mujoco.mj_forward(modelo, dados)
            if alvo is not None:
                np.testing.assert_allclose(dados.site("ponta").xpos, [*alvo, 0], atol=1e-10)
            renderer.update_scene(dados, camera=camera, scene_option=opcoes)
            quadro = renderer.render().copy()
            if np.std(quadro) < 2:
                raise RuntimeError("O renderizador devolveu uma imagem sem contraste.")
            quadros.append(quadro)
    diretorio = next(EPISODIOS.glob(f"{episodio:02d}-*"))
    (diretorio / "assets").mkdir(exist_ok=True)
    divisor = np.full((350, 4, 3), 225, dtype=np.uint8)
    salvar_png(diretorio / "assets/mujoco.png", np.hstack([quadros[0], divisor, quadros[1]]))
    print(f"EP{episodio:02d}: pixels RGB {quadros[0].shape}, poses {poses}")


def graus(*poses):
    return [tuple(map(math.radians, pose)) for pose in poses]


def main():
    capturar(1, graus((0, 0), (0, 90)), (.24, .08), -84)
    capturar(2, graus((0, 90), (90, 0)), (.15, .23), -68, mostrar_frame=True)
    capturar(3, graus((30, 60), (0, 90)), (.20, .15), -50, mostrar_frame=True)

    ep4 = EPISODIOS / "04-cinematica-inversa"
    sys.path.insert(0, str(ep4))
    from inversa import inversa

    with (ep4 / "alvos.csv").open(newline="") as arquivo:
        linha = next(csv.DictReader(arquivo))
    alvo = float(linha["x_m"]), float(linha["y_m"])
    capturar(4, inversa(*alvo), (.14, .15), -87, alvo=alvo)
    capturar(5, graus((0, 0), (30, 60)), (.24, .15), -86)


if __name__ == "__main__":
    main()
