"""Compara as cinco linguagens entre si e com as três poses extraídas do CAD (r180/r180.json)."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
POSES = json.loads((AQUI.parent / "r180" / "r180.json").read_text())["poses"]
SERVOS = [p["hip_rad"] for p in POSES.values()] + [-0.25, -0.2094, -0.1, 0.05, 0.1, 0.15, 0.2]
NAO_FECHA = 3.0


def compilar(pasta):
    fonte = str(AQUI / "quatro_barras")
    for comando in (["cc", "-std=c17", "-Wall", "-Wextra", "-Werror", fonte + ".c", "-lm", "-o", pasta + "/c"],
                    ["c++", "-std=c++20", "-Wall", "-Wextra", "-Werror", fonte + ".cpp", "-o", pasta + "/cpp"],
                    ["go", "build", "-o", pasta + "/go", fonte + ".go"],
                    ["rustc", "--edition=2021", "-O", fonte + ".rs", "-o", pasta + "/rust"]):
        subprocess.run(comando, check=True)
    return {"python": [sys.executable, fonte + ".py"], **{n: [f"{pasta}/{n}"] for n in ("c", "cpp", "go", "rust")}}


def main():
    with tempfile.TemporaryDirectory() as pasta:
        programas = compilar(pasta)
        saida = {}
        for nome, comando in programas.items():
            for q in SERVOS:
                texto = subprocess.run([*comando, repr(q)], check=True, capture_output=True, text=True).stdout
                saida[nome, q] = [float(v) for v in texto.split(",")]
            erro = subprocess.run([*comando, str(NAO_FECHA)], capture_output=True)
            assert erro.returncode, f"{nome} aceitou um laço impossível"
        for q in SERVOS:
            for nome in programas:
                assert all(abs(a - b) < 1e-9 for a, b in zip(saida[nome, q], saida["python", q])), (nome, q)
        for pose in POSES.values():
            esperado = [pose["shin_absolute_rad"], pose["guide_rad"], *pose["E_xz_m"]]
            assert all(abs(a - b) < 1e-6 for a, b in zip(saida["python", pose["hip_rad"]], esperado))
    print(f"{len(SERVOS) * len(programas)} execuções iguais nas cinco linguagens; 3 poses conferem com o CAD")


if __name__ == "__main__":
    main()
