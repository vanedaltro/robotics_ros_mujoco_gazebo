"""Grava as voltas da base diferencial do capítulo 7.1 para a cena roda-nao-ve-o-chao.

    python scripts/gravar_base_mujoco.py > src/cenas/r180/_base-mujoco.js

Para cada atrito, a cada 0,1 s: pose do simulador e pose integrada das rodas, em mm e mrad.
"""
import json

import mujoco as mj
import numpy as np

H, RAIO, BITOLA, FIM, CADA = 0.001, 0.1, 0.4, 6.2, 100


def montar(atrito):
    def roda(nome, y):
        return f"""<body pos="0 {y} 0"><joint name="{nome}" type="hinge" axis="0 1 0"/>
        <geom type="cylinder" size=".1 .02" euler="90 0 0" mass=".25" friction="{atrito}"/></body>"""

    apoios = "".join(f'<geom type="sphere" pos="{x} 0 -.08" size=".02" mass=".02" condim="1" priority="1"/>' for x in (-0.14, 0.14))
    m = mj.MjModel.from_xml_string(f"""<mujoco><option timestep="{H}" gravity="0 0 -9.81"/>
    <worldbody><geom type="plane" size="3 3 .1" friction="{atrito}"/>
    <body pos="0 0 .1"><freejoint/><geom type="box" size=".17 .15 .035" mass="3"/>
    {roda("direita", -0.2)}{roda("esquerda", 0.2)}{apoios}</body></worldbody>
    <actuator><velocity joint="direita" kv="1"/><velocity joint="esquerda" kv="1"/></actuator></mujoco>""")
    d = mj.MjData(m)
    d.ctrl[:] = [7, 3]
    return m, d


def gravar(atrito):
    m, d = montar(atrito)
    x = y = rumo = 0.0
    linhas = []
    for k in range(round(FIM / H) + 1):
        if k % CADA == 0:
            w, _, _, z = d.qpos[3:7]
            linhas.append([d.qpos[0], d.qpos[1], 2 * np.arctan2(z, w), x, y, rumo])
        mj.mj_step(m, d)
        direita, esquerda = d.qvel[-2:]
        avanco, giro = RAIO * (direita + esquerda) / 2 * H, RAIO * (direita - esquerda) / BITOLA * H
        x += avanco * np.cos(rumo + giro / 2)
        y += avanco * np.sin(rumo + giro / 2)
        rumo += giro
    linhas = np.array(linhas)
    linhas[:, 2] = np.unwrap(linhas[:, 2])
    return np.rint(1000 * linhas).astype(int).tolist()


print("// Gravado do MuJoCo", mj.__version__, "por scripts/gravar_base_mujoco.py. Não edite à mão.")
print("// Linhas a cada 0,1 s: x, y e rumo do robô; x, y e rumo pelas rodas (mm e mrad).")
print("export const VOLTAS =", json.dumps({str(a): gravar(a) for a in (1, 0.3, 0.1, 0.03)}, separators=(",", ":")) + ";")
