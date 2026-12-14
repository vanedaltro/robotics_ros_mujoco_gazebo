"""Executar no diretório do episódio: python testar.py [--mujoco]."""
import argparse
import csv
from pathlib import Path

import numpy as np
from cinematica import dh, fk

ROOT = Path(__file__).resolve().parent


def validar(usar_mujoco):
    if usar_mujoco:
        import mujoco

        modelo = ROOT.parent / "01-elos-e-juntas/python/arm.xml"
        model = mujoco.MjModel.from_xml_path(str(modelo))
        data = mujoco.MjData(model)
    erro = 0.
    with (ROOT / "poses.csv").open() as f:
        casos = list(csv.DictReader(f))
    for row in casos:
        a, b = np.deg2rad([float(row[k]) for k in ("q1_graus", "q2_graus")])
        pose = fk(a, b)
        esperado = [float(row[k]) for k in ("x_m", "y_m", "z_m")]
        np.testing.assert_allclose(pose[:3, 3], esperado, atol=1e-10, rtol=0)
        np.testing.assert_allclose(pose[3], [0, 0, 0, 1], atol=1e-10, rtol=0)
        R = pose[:3, :3]
        np.testing.assert_allclose(R.T @ R, np.eye(3), atol=1e-10, rtol=0)
        if usar_mujoco:
            for name, angle in (("ombro", a), ("cotovelo", b)):
                data.qpos[model.joint(name).qposadr[0]] = angle
            mujoco.mj_forward(model, data)
            ponta = data.site("ponta")
            erro = max(erro, float(np.max(np.abs(pose[:3, 3] - ponta.xpos))))
            np.testing.assert_allclose(pose[:3, 3], ponta.xpos, atol=1e-10, rtol=0)
            np.testing.assert_allclose(R, ponta.xmat.reshape(3, 3), atol=1e-10, rtol=0)
    # A torção de 90 graus leva o y local a +z. O deslocamento d sobe 0,10 m.
    T = dh(0, .10, .30, np.pi/2)
    np.testing.assert_allclose(T @ [0, .20, 0, 1], [.30, 0, .30, 1], atol=1e-10, rtol=0)
    print(f"NumPy: {len(casos)}/{len(casos)} poses e teste de torção 3D")
    if usar_mujoco:
        print(f"MuJoCo: {len(casos)}/{len(casos)} poses (posição e orientação), erro máximo de posição {erro:.3e} m")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--mujoco", action="store_true")
    validar(parser.parse_args().mujoco)
