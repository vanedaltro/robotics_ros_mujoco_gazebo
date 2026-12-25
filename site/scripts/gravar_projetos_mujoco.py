"""Grava os ensaios de MuJoCo que as cenas dos capítulos 10.3 e 10.6 mostram.

    python scripts/gravar_projetos_mujoco.py > src/cenas/projetos/_gravado.js

O robô do 10.3 vem do próprio capítulo: o programa lê o bloco de código do texto e o executa.
"""
import json
import re
from pathlib import Path

import mujoco as mj
import numpy as np

CAPITULO = Path(__file__).parent.parent / "src/content/docs/projetos/projeto-equilibrio.md"
CADA = 25                                    # ms entre linhas do 10.3
PESOS = {"original": [80, 900, 30, 12], "freio": [80, 900, 300, 12], "posicao": [8000, 900, 30, 12]}


def ensaios_do_equilibrio():
    codigo = re.search(r"```python\n(.*?)```", CAPITULO.read_text(), re.S).group(1)
    robo = {"__name__": "robo"}
    exec(codigo, robo)
    casos = {nome: (robo["projetar"](q), 2.0) for nome, q in PESOS.items()}
    casos["calma"] = (casos["original"][0], 3.9)
    saida = {}
    for nome, (K, subida) in casos.items():
        for empurrao in (0, 8, 40):
            r = robo["ensaiar"](K, empurrao, subida=subida)
            linhas = np.c_[1e4 * r[::CADA, 1:3], 1e4 * r[::CADA, 3]]
            saida[f"{nome}-{empurrao}"] = {
                "pico": round(100 * r[:, 1].max(), 2),
                "pitch": round(float(np.degrees(abs(r[:, 3]).max())), 2),
                "torque": round(abs(r[:, 4]).max(), 3),
                "linhas": np.rint(linhas).astype(int).tolist(),
            }
    return saida


def queda_da_esfera(h, fim=0.95):
    m = mj.MjModel.from_xml_string(f"""<mujoco><option timestep="{h}" integrator="Euler" gravity="0 0 -9.81"/>
    <worldbody><geom type="plane" size="3 3 .1"/><body pos="0 0 1.1"><joint type="slide" axis="0 0 1"/>
    <geom type="sphere" size=".1" mass="1"/></body></worldbody></mujoco>""")
    d = mj.MjData(m)
    alturas = [1.1]
    for _ in range(round(fim / h)):
        mj.mj_step(m, d)
        alturas.append(1.1 + d.qpos[0])
    return np.rint(1e5 * np.array(alturas)).astype(int).tolist()


def compacto(dados):
    return json.dumps(dados, separators=(",", ":"))


print("// Gravado do MuJoCo", mj.__version__, "por scripts/gravar_projetos_mujoco.py. Não edite à mão.")
print(f"// Uma linha a cada {CADA} ms: avanço e referência (0,1 mm) e pitch (0,1 mrad). Picos em cm, graus e N·m.")
print("export const EQUILIBRIO =", compacto(ensaios_do_equilibrio()) + ";")
print("// Altura do centro da esfera a cada passo, em centésimos de mm. A chave é o passo em ms.")
print("export const ESFERA =", compacto({str(ms): queda_da_esfera(ms / 1000) for ms in (2, 5, 10)}) + ";")
