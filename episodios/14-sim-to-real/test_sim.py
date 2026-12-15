import unittest
from math import isclose
from sim import World, PD, LIMIT, DT, STEPS, command, observe, run, metrics, read_cases, eval_cases, summary, worlds

class TestSim(unittest.TestCase):
    def test_equilibrium(self):
        rows=run(PD(2, .2, 1),World(q0=.24))
        self.assertTrue(all(isclose(row[1], .24, abs_tol=1e-12) for row in rows[:110]))
    def test_payload_increases_fall(self):
        ctrl=PD(0,0,1)
        self.assertLess(run(ctrl,World(payload=.07,q0=0))[1][1],0)
        self.assertAlmostEqual(run(ctrl,World(q0=0))[1][1],0)
    def test_actuator_limits(self):
        self.assertEqual(command(PD(10,2,1),0,-2,0),LIMIT)
        self.assertEqual(command(PD(10,2,1),0,2,0),-LIMIT)
    def test_delay(self):
        states=[(.01,0.),(.02,1.),(.03,2.)]
        self.assertEqual(observe(states,2,World(delay=2)),(.01,0.))
        self.assertEqual(observe(states,0,World(delay=3)),(.01,0.))
    def test_paired_and_disjoint(self):
        fixtures={}
        train=set(worlds(1401,16,"nominal"))|set(worlds(1402,48,"varied"))
        for group,i,c,w,p in read_cases():
            self.assertNotIn(w,train)
            fixtures.setdefault((group,i),{})[c]=w
        self.assertEqual(len(fixtures),112)
        self.assertTrue(all(len(v)==2 and len(set(v.values()))==1 for v in fixtures.values()))
    def test_stress_and_metric(self):
        x=summary(eval_cases())
        self.assertEqual(x["stress"]["nominal"]["success"],0)
        self.assertEqual(x["stress"]["randomizado"]["success"],0)
        self.assertEqual(x["reservado"]["nominal"]["success"],x["reservado"]["randomizado"]["success"])
        self.assertLess(x["reservado"]["randomizado"]["rmse_deg"],x["reservado"]["nominal"]["rmse_deg"])
        self.assertEqual(metrics([(k*DT,0,0,0,0,0) for k in range(STEPS)])["success"],1)

if __name__=="__main__":
    unittest.main()
