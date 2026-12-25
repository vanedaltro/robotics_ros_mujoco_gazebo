"""Grava os ensaios de MuJoCo da cena do capítulo P4 (troca de apoio, salto e degraus).

    python scripts/gravar_pernas_mujoco.py > src/cenas/extras/_ensaios-pernas.js

O programa é o p71.py do pacote que o leitor baixa, public/midia/projetos-71-76.zip.
"""
import json
import sys
import types
import zipfile
from pathlib import Path

import mujoco as mj
import numpy as np

PACOTE = zipfile.ZipFile(Path(__file__).parent.parent / "public/midia/projetos-71-76.zip")
COMANDO = "u=np.array([base+dif,base-dif])"
# O erro contado no capítulo: a troca de lado continua valendo depois do pouso da roda direita.
ERRO = COMANDO + "\n        if modo=='troca' and lado and estado==4:u=u[::-1]"
# nome: (modo, programa com o erro?, início, fim, ms entre linhas)
ENSAIOS = {
    "troca": ("troca", False, 0.9, 2.3, 4),
    "erro": ("troca", True, 1.9, 8.9, 20),
    "salto": ("salto", False, 0.9, 1.7, 4),
    "degraus": ("escada", False, 1.2, 5.4, 10),
}


def carregar(com_erro):
    pernas = types.ModuleType("pernas")
    exec(PACOTE.read("pernas.py").decode(), pernas.__dict__)
    sys.modules["pernas"] = pernas
    codigo = PACOTE.read("p71.py").decode()
    assert codigo.count(COMANDO) == 1
    programa = {"__name__": "p71"}
    exec(codigo.replace(COMANDO, ERRO) if com_erro else codigo, programa)
    return programa["executar"]


def gravar(modo, com_erro, inicio, fim, cada):
    a = carregar(com_erro)(modo)
    # colunas do p71: t, x, ref, z, rolagem, pitch, N esquerda, N direita, extensões, fase, ...
    trecho = a[round(1000 * inicio):round(1000 * fim) + 1]
    linhas = np.c_[1e4 * trecho[:, [1, 3, 4, 5]], 10 * trecho[:, [6, 7]], 1e4 * trecho[:, [8, 9]], trecho[:, 10]][::cada]
    sem_carga = (trecho[:, 6:8] < 1).sum(axis=1)
    return {
        "inicio": inicio,
        "cada": cada,
        "pico": round(trecho[:, 6:8].max()),
        "rolagem": round(float(np.degrees(abs(trecho[:, 4]).max())), 2),
        "pitch": round(float(np.degrees(abs(trecho[:, 5]).max())), 2),
        "umaRoda": int((sem_carga == 1).sum()),
        "voo": int((sem_carga == 2).sum()),
        "linhas": np.rint(linhas).astype(int).tolist(),
    }


print("// Gravado do MuJoCo", mj.__version__, "por scripts/gravar_pernas_mujoco.py. Não edite à mão.")
print("// Linhas: x e z do tronco (0,1 mm), rolagem e pitch (0,1 mrad), forças do chão à esquerda e à direita (0,1 N),")
print("// extensões das pernas (0,1 mm) e fase. Pico em N, ângulos em graus, umaRoda e voo em ms.")
print("export const ENSAIOS =", json.dumps({n: gravar(*c) for n, c in ENSAIOS.items()}, separators=(",", ":")) + ";")
