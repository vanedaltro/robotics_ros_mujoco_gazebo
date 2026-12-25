"""Grava os voos da cena do capítulo V7 (drone com navegação estimada).

    python scripts/gravar_drone_estimado.py > src/cenas/voo/_voos-estimados.js

O programa é o p68.py do pacote que o leitor baixa, public/midia/projetos-61-70.zip.
Aqui só mudam o vento e o intervalo entre as correções dos sensores externos.
"""
import json
import sys
import types
import zipfile
from pathlib import Path

import numpy as np

PACOTE = zipfile.ZipFile(Path(__file__).parent.parent / "public/midia/projetos-61-70.zip")
CORRECAO = "if k%10==0:"
# nome: condição que decide se chegam posição, barômetro e atitude neste passo de 5 ms
INTERVALOS = {"50": CORRECAO, "500": "if k%100==0:", "nunca": "if k%10==0 and t<3:"}
VENTOS = (0, 3, 6)


def carregar(condicao):
    quad = types.ModuleType("quad")
    exec(PACOTE.read("quad.py").decode(), quad.__dict__)
    sys.modules["quad"] = quad
    codigo = PACOTE.read("p68.py").decode()
    assert codigo.count(CORRECAO) == 1
    programa = {"__name__": "p68"}
    exec(codigo.replace(CORRECAO, condicao), programa)
    return programa["executar"]


def gravar(executar, vento):
    # colunas do p68: t, posição, referência, estimativa, ângulos, erro da estimativa
    voo = executar(vento=float(vento))
    rota = np.linalg.norm(voo[:, 1:4] - voo[:, 4:7], axis=1)
    linhas = np.c_[1000 * voo[:, 1:4], 1000 * voo[:, 7:10], 1000 * voo[:, 10:13]][::4]
    return {
        "rota": round(100 * float(np.sqrt(np.mean(rota**2))), 2),
        "pico": round(100 * float(rota.max()), 1),
        "estimativa": round(100 * float(np.sqrt(np.mean(voo[:, 13] ** 2))), 2),
        "linhas": np.rint(linhas).astype(int).tolist(),
    }


print("// Gravado por scripts/gravar_drone_estimado.py a partir do p68.py. Não edite à mão.")
print("// Uma linha a cada 0,1 s: posição real (mm), posição estimada (mm) e ângulos reais (mrad). Erros em cm.")
voos = {}
for nome, condicao in INTERVALOS.items():
    executar = carregar(condicao)
    voos[nome] = {vento: gravar(executar, vento) for vento in VENTOS}
print("export const VOOS = " + json.dumps(voos, separators=(",", ":")) + ";")
