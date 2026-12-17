import csv
import math
import tempfile
from pathlib import Path
import unittest

from verificar import CASES, DT, delta, medir, step, validar


class Metricas(unittest.TestCase):
    def test_modelo_ideal(self):
        n = (0., 0., 0.)
        straight = step(n, 6, 6)
        spin = step(n, -math.pi*1.5, math.pi*1.5)
        curve = step(n, 3*math.pi, 6*math.pi)
        for actual, expected in ((straight, (.30, 0, 0)),
                                 (spin, (0, 0, math.pi/2)),
                                 (curve, (.45, .45, math.pi/2))):
            for a, b in zip(actual, expected):
                self.assertAlmostEqual(a, b, places=10)

    def test_pipeline_com_csv_sintetico(self):
        yaw0, origin_x, origin_y = 2.1, 1.0, -0.2
        c, s = math.cos(yaw0), math.sin(yaw0)
        with tempfile.TemporaryDirectory() as directory:
            results = {}
            for case, (wl, wr, steps) in CASES.items():
                path = Path(directory) / f"{case}.csv"
                with path.open("w", newline="") as fp:
                    w = csv.writer(fp)
                    w.writerow(("tempo_s", "x_m", "y_m", "yaw_rad", "theta_esq_rad", "theta_dir_rad"))
                    for i in range(steps + 1):
                        t = i * DT
                        x, y, th = step((0., 0., 0.), wl*t, wr*t)
                        # Rebase feito de propósito e ângulos circulares, para
                        # testar frame e a passagem por +π em yaw e encoders.
                        w.writerow((.3+t, origin_x+c*x-s*y, origin_y+s*x+c*y,
                                    delta(yaw0+th), delta(1.+wl*t), delta(-.4+wr*t)))
                results[case] = medir(case, path)
                error = results[case]["erro_encoder_vs_mundo"]
                self.assertLess(error["distancia_m"], 1e-10)
                self.assertLess(error["angulo_rad"], 1e-10)
            validar(results)
            results["curva"]["erro_mundo_vs_ideal"]["distancia_m"] = .5
            with self.assertRaisesRegex(ValueError, "pose mundial"):
                validar(results)


if __name__ == "__main__":
    unittest.main()
