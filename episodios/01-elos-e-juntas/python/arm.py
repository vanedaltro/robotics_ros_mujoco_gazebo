"""Geometria do braço 2R. Entradas em radianos; saída em metros."""
import csv
from math import cos, radians, sin
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
L1, L2 = 0.30, 0.20


def ponta(q1, q2):
    return (L1 * cos(q1) + L2 * cos(q1 + q2),
            L1 * sin(q1) + L2 * sin(q1 + q2))


def casos():
    with (ROOT / "poses.csv").open(newline="") as f:
        for linha in csv.DictReader(f):
            a, b = (float(linha[k]) for k in ("ombro_graus", "cotovelo_graus"))
            x, y = (float(linha[k]) for k in ("x_m", "y_m"))
            yield a, b, (x, y)


if __name__ == "__main__":
    for a, b, esperado in casos():
        x, y = ponta(radians(a), radians(b))
        print(f"({a:+.0f}°, {b:+.0f}°) → ({x:+.6f}, {y:+.6f}) m")
        assert max(abs(x - esperado[0]), abs(y - esperado[1])) < 1e-9
