import math
import unittest
import numpy as np
from mpc import *

class TestMPC(unittest.TestCase):
    def test_hand(self):
        plans=hand()
        self.assertEqual(len(plans),5)
        cost,a,b,q1,q2,_=plans[0]
        self.assertAlmostEqual(cost,.120870423,places=8)
        self.assertEqual((a,b),(.15,-.15))
        self.assertAlmostEqual(math.degrees(q1),1.527887454)
        self.assertAlmostEqual(math.degrees(q2),1.392075236)
    def test_replan(self):
        self.assertEqual(hand(hand()[0][3],.1)[0][1:3],(0.,0.))
    def test_infeasible(self):
        torque,fallback=MPC().step(.1,2.)
        self.assertTrue(fallback)
        self.assertLessEqual(abs(torque),MAX)
    def test_command_bounds(self):
        for _,imp in SCENARIOS:
            for cls in (PID,MPC):
                self.assertTrue(np.all(np.abs(rollout(cls(),imp)[:,2])<=MAX))
    def test_disturbance_can_break_limits(self):
        nominal=metrics(rollout(MPC(),0.))
        stressed=metrics(rollout(MPC(),.8))
        self.assertEqual(nominal["violations"],0)
        self.assertGreater(stressed["violations"],0)
        self.assertGreater(stressed["fallback"],0)

if __name__=="__main__": unittest.main()
