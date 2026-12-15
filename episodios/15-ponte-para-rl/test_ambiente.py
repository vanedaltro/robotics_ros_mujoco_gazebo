import math
import unittest
import warnings
import numpy as np
from gymnasium.utils.env_checker import check_env
from ambiente import ArmEnv, Case, LIMIT, score
from benchmark import PID, MPC, cases, rollout

class Tests(unittest.TestCase):
    def test_conta(self):
        result=score(.10,.40,.20,.5,0,1)
        self.assertAlmostEqual(result[0],-.0248)
        self.assertEqual(result[1:],(0,False,False,False,False))

    def test_prazo_e_sucesso(self):
        self.assertEqual(score(.02,.05,.02,.5,14,200)[1:],(15,True,False,True,False))
        self.assertEqual(score(.02,.21,.02,.5,14,200)[1:],(0,False,False,False,True))

    def test_limite(self):
        self.assertEqual(score(math.pi/3+.01,0,0,0,0,200)[1:],(0,False,True,True,False))

    def test_gym(self):
        with warnings.catch_warnings():
            warnings.filterwarnings("ignore",message=".*Box observation space.*infinity.*")
            check_env(ArmEnv(),skip_render_check=True)

    def test_step_aplica_torque(self):
        e=ArmEnv()
        e.reset(options={"case":Case(0,0,0,0,.03,0)})
        self.assertEqual(e.step([2])[4]["torque"],LIMIT)
        with self.assertRaises(ValueError):
            e.step([float("nan")])

    def test_baselines(self):
        for cls in PID,MPC:
            case=cases()[0]
            result,_,trace=rollout(case,cls)
            self.assertTrue(all(abs(z[3])<=LIMIT for z in trace))
            self.assertLessEqual(result["duration"],2.)
            self.assertEqual(rollout(case,cls)[2],trace)

if __name__=="__main__":
    unittest.main()
