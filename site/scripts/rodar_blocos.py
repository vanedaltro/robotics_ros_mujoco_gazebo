"""Roda, em sequência, os blocos Python de um capítulo e compara com a saída impressa no texto.

    python scripts/rodar_blocos.py bracos/quaternios controle/pid

É o que o leitor faz ao colar tudo no mesmo arquivo. Serve para capítulos que só usam NumPy, SciPy e SymPy
e que não importam arquivos salvos em outro bloco.
"""
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

CAPITULOS = Path(__file__).resolve().parent.parent / "src/content/docs"
BLOCO = re.compile(r"```(\w*)[^\n]*\n(.*?)```", re.S)
MARCA = "@@bloco "


def rodar(blocos):
    """Devolve o que cada bloco Python imprimiu, pelo índice, e a última linha de erro."""
    programa = "".join(f'\nprint("{MARCA}{k}")\n{texto}' for k, (lingua, texto) in enumerate(blocos) if lingua == "python")
    with tempfile.TemporaryDirectory() as pasta:
        r = subprocess.run([sys.executable, "-c", programa], capture_output=True, text=True, cwd=pasta, timeout=120,
                           env={**os.environ, "MPLBACKEND": "Agg"})
    partes = (p.partition("\n") for p in r.stdout.split(MARCA)[1:])
    return {int(k): texto.strip() for k, _, texto in partes}, r.stderr.strip().rpartition("\n")[2]


def conferir(capitulo):
    blocos = BLOCO.findall((CAPITULOS / f"{capitulo}.md").read_text())
    saidas, erro = rodar(blocos)
    esperadas = {k - 1: texto.strip() for k, (lingua, texto) in enumerate(blocos)
                 if k and lingua in ("", "text") and blocos[k - 1][0] == "python"}
    ruins = [k for k, texto in esperadas.items() if saidas.get(k) != texto]
    print(f"{capitulo}: {len(esperadas) - len(ruins)} de {len(esperadas)} saídas iguais {erro}")
    return not ruins and not erro


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    sys.exit(0 if all([conferir(c) for c in sys.argv[1:]]) else 1)
