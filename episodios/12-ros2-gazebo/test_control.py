import unittest
import io
from pathlib import Path
from xml.etree import ElementTree as ET

from control import Gate, NS, Sample, read_joint, replay, torque


class TestControl(unittest.TestCase):
    def test_hand(self):
        self.assertAlmostEqual(torque(.10,.20),.18924458876534643,places=9)
        self.assertEqual(torque(-.18,0),.60)
    def test_handles_name_order(self):
        self.assertEqual(read_joint(["pinça","ombro"],[7.,.1],[2.,.2]),(.1,.2))
        for n,p,v in ((["ombro","ombro"],[1,2],[3,4]),(["ombro"],[1],[]),(["outro"],[0],[0]),(["ombro"],[float("nan")],[0])):
            self.assertIsNone(read_joint(n,p,v))
    def test_source_and_reception_timeout(self):
        g=Gate()
        self.assertTrue(g.accept(Sample(20*NS,20*NS,0.,0.),20*NS))
        self.assertEqual(g.command(99*NS,99*NS)[0],"tracking")
        self.assertEqual(g.command(100*NS,20*NS),("stale",0.))
        self.assertEqual(g.command(21*NS,100*NS),("stale",0.))
    def test_reorder_and_future(self):
        g=Gate(); self.assertTrue(g.accept(Sample(20,50,0.,0.),30))
        self.assertFalse(g.accept(Sample(19,55,2.,3.),55))
        self.assertFalse(g.accept(Sample(56,55,2.,3.),55))
        self.assertEqual(g.command(51,19),("clock_reset",0.))
        self.assertIsNone(Gate().last)
    def test_expected_replay(self):
        out=io.StringIO()
        with Path("fixture.csv").open() as src: replay(src,out)
        self.assertEqual(out.getvalue(),Path("expected.csv").read_text())
    def test_configuration_contract(self):
        u=ET.parse("gazebo/braco.urdf.xacro").getroot()
        self.assertEqual(u.find("./ros2_control/joint").get("name"),"ombro")
        self.assertEqual(u.find("./ros2_control/joint/command_interface").get("name"),"effort")
        self.assertEqual([e.get("name") for e in u.findall("./ros2_control/joint/state_interface")],["position","velocity"])
        self.assertEqual(ET.parse("gazebo/bancada.sdf").findtext(".//gravity"),"0 -9.81 0")


if __name__=="__main__": unittest.main()
