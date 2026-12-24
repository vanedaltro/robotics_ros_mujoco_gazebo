import csv
from pathlib import Path
import re
import tempfile
import unittest
import xml.etree.ElementTree as ET

from comparar import WHEEL_DAMPING, WHEELS, check, model_source, summarize


SDF = """<sdf version="1.9"><world name="diferencial">
<model name="piso"><link name="chao"><collision name="c"/></link></model>
<model name="base_diferencial"><plugin name="controle" filename="old.so"/>
<link name="chassi"><collision name="apoio"><surface><friction><ode>
<mu>0.01</mu><mu2>0.01</mu2></ode></friction></surface></collision></link>
<joint name="motor_esq"><axis><xyz>0 1 0</xyz></axis></joint>
<joint name="motor_dir"><axis><xyz>0 1 0</xyz></axis></joint>
</model></world></sdf>"""

HEADER = (
    "t_s", "tau_nm_por_roda", "x_m", "y_m", "yaw_rad", "v_base_m_s",
    "r_omega_esq_m_s", "r_omega_dir_m_s",
)


class TestComparar(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name)

    def test_somente_os_campos_de_atrito_diferem(self):
        baseline = self.path / "base.sdf"
        baseline.write_text(SDF)
        model_source(baseline, self.path)
        high = ET.parse(self.path / "aderente.sdf")
        low = ET.parse(self.path / "liso.sdf")
        wheel_plugin = "world/model[@name='base_diferencial']/plugin"
        self.assertEqual(high.find(wheel_plugin).attrib["name"], "Patinagem")
        floor = "world/model[@name='piso']/link/collision/surface/friction/ode"
        for field in ("mu", "mu2"):
            self.assertEqual(float(high.find(floor + "/" + field).text), 1)
            self.assertEqual(float(low.find(floor + "/" + field).text), .05)
            high.find(floor + "/" + field).text = low.find(floor + "/" + field).text
        self.assertEqual(ET.tostring(high.getroot()), ET.tostring(low.getroot()))

    def test_rodas_tem_a_mesma_perda_do_mujoco(self):
        """Sem a perda, a roda no piso liso disparava e o robô girava 23,8°."""
        baseline = self.path / "base.sdf"
        baseline.write_text(SDF)
        model_source(baseline, self.path)
        for floor in ("aderente", "liso"):
            robot = ET.parse(self.path / f"{floor}.sdf").find("world/model[@name='base_diferencial']")
            for wheel in WHEELS:
                damping = robot.find(f"joint[@name='{wheel}']/axis/dynamics/damping")
                self.assertEqual(float(damping.text), WHEEL_DAMPING)
        mujoco_model = Path(__file__).resolve().parents[1] / "simuladores" / "mujoco_diferencial.py"
        self.assertEqual(
            [float(v) for v in re.findall(r'damping="([^"]+)"', mujoco_model.read_text(encoding="utf-8"))],
            [WHEEL_DAMPING] * 2,
        )

    def fixture(self, name, v, wheel, yaw=0.0):
        file = self.path / f"{name}.csv"
        with file.open("w", newline="") as fp:
            writer = csv.writer(fp)
            writer.writerow(HEADER)
            for i in range(161):
                t = i / 100
                writer.writerow((t, .1, v*t, 0, yaw*t, v, wheel, wheel))
        return summarize(file)

    def test_detector_separa_cases_sinteticos(self):
        high = self.fixture("aderente", 1.0, 1.01)
        low = self.fixture("liso", 0.3, 2.0)
        self.assertEqual(high["amostras"], 91)
        self.assertAlmostEqual(low["erro_dir_mediana_m_s"], 1.7)
        check({"aderente": high, "liso": low})

    def test_detector_recusa_robo_em_curva(self):
        high = self.fixture("aderente", 1.0, 1.01)
        low = self.fixture("liso", 0.3, 2.0, yaw=.5)
        with self.assertRaisesRegex(ValueError, "virou"):
            check({"aderente": high, "liso": low})


if __name__ == "__main__":
    unittest.main()
