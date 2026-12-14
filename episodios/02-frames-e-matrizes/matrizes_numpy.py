"""O mesmo braço 2R com NumPy: execute python matrizes_numpy.py."""
from math import cos, radians, sin
import csv

import numpy as np

from matrizes import EP1, elo as elo_manual, mm


def elo(q: float, comprimento: float) -> np.ndarray:
    c, s = cos(q), sin(q)
    return np.array(
        [[c, -s, comprimento * c],
         [s,  c, comprimento * s],
         [0,  0, 1]],
        dtype=np.float64,
    )


def main() -> None:
    origem_da_ponta = np.array([0.0, 0.0, 1.0])
    with (EP1 / "poses.csv").open(newline="") as arquivo:
        poses = list(csv.DictReader(arquivo))
    assert len(poses) == 5
    for pose in poses:
        a = float(pose["ombro_graus"])
        b = float(pose["cotovelo_graus"])
        q1, q2 = radians(a), radians(b)
        T = elo(q1, 0.30) @ elo(q2, 0.20)
        xy = (T @ origem_da_ponta)[:2]
        np.testing.assert_allclose(T, mm(elo_manual(q1, 0.30), elo_manual(q2, 0.20)), rtol=0, atol=1e-12)
        np.testing.assert_allclose(xy, [float(pose["x_m"]), float(pose["y_m"])], rtol=0, atol=1e-12)
        print(f"ombro={a:5.0f}°, cotovelo={b:5.0f}° → ponta ({xy[0]:.6f}, {xy[1]:.6f}) m")

    ponto = np.array([1.0, 0.0, 1.0])
    giro = elo(np.pi / 2, 0.0)
    deslocamento = elo(0.0, 2.0)
    np.testing.assert_allclose(giro @ deslocamento @ ponto, [0.0, 3.0, 1.0], rtol=0, atol=1e-12)
    np.testing.assert_allclose(deslocamento @ giro @ ponto, [2.0, 1.0, 1.0], rtol=0, atol=1e-12)
    print(f"NumPy {np.__version__}: 5 poses e 2 ordens conferidas.")


if __name__ == "__main__":
    main()
