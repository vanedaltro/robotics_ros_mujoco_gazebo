"""Testes do verificador com amostras sintéticas, não resultados do Gazebo."""
import csv
import math
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from verificar import conferir, preparar

class Verificador(unittest.TestCase):
    def fake(self, out, *, bad_yaw=False):
        for mode in ("reta", "curva"):
            curved = mode == "curva"
            with (out / f"{mode}.csv").open("w", newline="") as f:
                w = csv.writer(f)
                w.writerow("tempo_s,x_m,y_m,yaw_rad,delta_e_rad,delta_d_rad,roda_e_rad,roda_d_rad".split(","))
                radius = .60 / math.tan(math.pi / 6)
                for j in range(3001):
                    t = j / 1000
                    yaw = .20 * t / radius if curved else 0.
                    x = radius * math.sin(yaw) if curved else .20 * t
                    y = radius * (1. - math.cos(yaw)) if curved else 0.
                    if bad_yaw and curved and j == 3000:
                        yaw += math.radians(20)
                    left, right = (.15 / radius if curved else 0., -.15 / radius if curved else 0.)
                    left_angle = math.atan2(.60, radius - .15) if curved else 0.
                    right_angle = math.atan2(.60, radius + .15) if curved else 0.
                    w.writerow((.5 + t, x, y, yaw, left_angle, right_angle,
                                4 * (1 - left) * t, 4 * (1 - right) * t))
    def test_accepts_ideal_reference_rows(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d)
            self.fake(out)
            self.assertTrue(all(row["passou"] for row in conferir(out).values()))
    def test_rejects_bad_yaw(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d)
            self.fake(out, bad_yaw=True)
            self.assertFalse(conferir(out)["curva"]["passou"])
    def test_replay_replaces_only_stock_plugin(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d)
            source = Path(__file__).resolve().parents[1] / "simuladores/ackermann.sdf"
            preparar(out, source)
            model = ET.parse(out / "ackermann-lab.sdf").find(".//model[@name='base_ackermann']")
            self.assertIsNotNone(model.find("plugin[@name='AckermannLab']"))
            self.assertIsNone(model.find("plugin[@name='gz::sim::systems::AckermannSteering']"))
            self.assertEqual(len(model.findall("joint")), 6)

if __name__ == "__main__":
    unittest.main()
