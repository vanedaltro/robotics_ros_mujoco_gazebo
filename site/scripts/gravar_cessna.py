"""Grava os voos do Cessna no JSBSim para a cena do capítulo V15.

    python scripts/gravar_cessna.py > src/cenas/voo/_voos-cessna.js

O programa é o que está impresso no capítulo. Precisa de `pip install jsbsim`.
Aqui só mudam a antecipação da curva e a velocidade de partida.
"""
import contextlib
import io
import json
import re
from pathlib import Path

import jsbsim
import numpy as np

CAPITULO = Path(__file__).parent.parent / "src/content/docs/voo/projeto-asa-fixa.md"
PROGRAMA = re.search(r"```python\n(.*?)```", CAPITULO.read_text(), re.S)[1]
AVISO, NOS = "[0] - 50 and", '"vc-kts": 95'
CADA = 0.5  # s entre linhas
assert PROGRAMA.count(AVISO) == PROGRAMA.count(NOS) == 1


def gravar(aviso, nos):
    programa = PROGRAMA.replace(AVISO, f"[0] - {aviso} and").replace(NOS, f'"vc-kts": {nos}')
    v = {}
    with contextlib.redirect_stdout(io.StringIO()):
        exec(programa, v)
    passo = round(CADA / v["dt"])
    linhas = np.c_[v["norte"], v["leste"], 10 * v["altura"], 1000 * v["rolagem"]][::passo]
    return {
        "V": round(float(v["V_0"]), 2),
        "lesteMax": round(float(v["leste"].max()), 1),
        "lesteFinal": round(float(v["leste"][-1]), 1),
        "rolagem": round(float(np.degrees(abs(v["rolagem"]).max())), 1),
        "altura": round(float(v["altura"].max()), 2),
        "linhas": np.rint(linhas).astype(int).tolist(),
    }


print("// Gravado do JSBSim", jsbsim.__version__, "por scripts/gravar_cessna.py. Não edite à mão.")
print("// Uma linha a cada 0,5 s: norte e leste (m), altura (0,1 m) e rolagem (mrad).")
voos = {nos: {aviso: gravar(aviso, nos) for aviso in (50, 150, 250, 400)} for nos in (95, 110)}
print("export const VOOS = " + json.dumps(voos, separators=(",", ":")) + ";")
