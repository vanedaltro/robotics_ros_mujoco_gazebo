"""Roda os blocos Python e C++ de um capítulo e compara com a saída impressa no texto.

    python scripts/rodar_blocos.py bracos/quaternios controle/pid

Python: tudo em sequência, como quem cola no mesmo arquivo. C++: cada bloco com `int main(` é um programa; um bloco
que começa com `// arquivo: nome.hpp` é salvo e vale para os programas seguintes. Blocos de Arduino ficam de fora. Serve para capítulos que só usam NumPy, SciPy e SymPy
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
ARQUIVO = re.compile(r"// arquivo: (\S+)")
COMPILAR = ["g++", "-std=c++20", "-O1", "-Wall", "-Wextra", "-Werror", "-pthread", "-fsanitize=address,undefined"]


def rodar_cpp(blocos):
    """Compila e roda cada programa C++. Devolve o que ele imprimiu, pelo índice, e a primeira linha de erro."""
    saidas, erro = {}, ""
    with tempfile.TemporaryDirectory() as pasta:
        for k, (lingua, texto) in enumerate(blocos):
            if lingua != "cpp" or "<Arduino.h>" in texto:
                continue
            nome = ARQUIVO.match(texto)
            fonte = Path(pasta, nome[1] if nome else f"bloco{k}.cpp")
            fonte.write_text(texto)
            if "int main(" not in texto:
                continue
            r = subprocess.run([*COMPILAR, fonte.name, "-o", "programa"], capture_output=True, text=True, cwd=pasta, timeout=120)
            if r.returncode == 0:
                r = subprocess.run(["./programa"], capture_output=True, text=True, cwd=pasta, timeout=60)
            saidas[k] = r.stdout.rstrip()
            erro = erro or r.stderr.strip().partition("\n")[0]
    return saidas, erro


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
    saidas_cpp, erro_cpp = rodar_cpp(blocos)
    saidas, erro = saidas | saidas_cpp, erro or erro_cpp
    esperadas = {k - 1: texto.strip() for k, (lingua, texto) in enumerate(blocos)
                 if k and lingua in ("", "text") and (blocos[k - 1][0] == "python" or k - 1 in saidas_cpp)}
    ruins = [k for k, texto in esperadas.items() if saidas.get(k, "").strip() != texto]
    print(f"{capitulo}: {len(esperadas) - len(ruins)} de {len(esperadas)} saídas iguais {erro}")
    return not ruins and not erro


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    sys.exit(0 if all([conferir(c) for c in sys.argv[1:]]) else 1)
