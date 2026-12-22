import math
from pathlib import Path
import tempfile
import unittest
import xml.etree.ElementTree as ET
from verificar import CASES, avaliar, preparar, relative_pose

class Verificador(unittest.TestCase):
    def test_pose_in_initial_body_axes(self):
        a = {"x_m": 2., "y_m": 5., "yaw_rad": math.pi / 2}
        b = {"x_m": 2., "y_m": 5.4, "yaw_rad": math.pi / 2}
        self.assertAlmostEqual(relative_pose(a, b)[0], .4)
        self.assertAlmostEqual(relative_pose(a, b)[1], 0.)
    def test_accepts_ideal_each_axis(self):
        for case, data in CASES.items():
            self.assertTrue(avaliar(case, *data, (.045, .052))["passou"])
    def test_rejects_wrong_sign_and_axis(self):
        for pose in ((0., -.40, 0.), (.30, .40, 0.), (0., .40, -.40)):
            self.assertFalse(avaliar("lateral", pose, CASES["lateral"][1], (.05,.05))["passou"])
        self.assertFalse(avaliar("giro", (0., 0., -.60), CASES["giro"][1], (.05,.05))["passou"])
    def test_mirror_sign_and_controller_replacement(self):
        source = Path(__file__).resolve().parents[1] / "simuladores/mecanum.sdf"
        with tempfile.TemporaryDirectory() as d:
            out = Path(d)
            preparar(out, source)
            car = ET.parse(out / "mecanum-lab.sdf").find(".//model[@name='base_mecanum']")
            self.assertEqual(len(car.findall("joint")), 52)
            self.assertEqual([p.get("name") for p in car.findall("plugin")], ["MecanumLab"])
            wheel_xy = ((.16, .15), (.16, -.15), (-.16, .15), (-.16, -.15))
            for i, sign in enumerate((-1, 1, 1, -1)):
                a = car.find(f"./link[@name='roda_{i}']/pose").text.split()
                self.assertEqual(tuple(map(float, a[:2])), wheel_xy[i])
                # No rolete mais baixo em repouso, o eixo passa pela diagonal (1, ±1)
                # em x/y. A condição sem deslizamento ao longo dele é vx ± vy = rω.
                b = car.find(f"./link[@name='rolete_{i}_9']/pose").text.split()
                self.assertAlmostEqual(math.tan(float(b[-1])), sign)

if __name__ == "__main__":
    unittest.main()
