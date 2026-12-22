"""Contratos dos controladores do caderno 20."""

import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.arena import BASE, SHARE, LinearMPC, NonlinearMPC, Residual, ResidualEnv
from sim.body_bench import controller, episode
from sim.body_env import Body, BodyEnv, plan
from sim.rl_env import LIMIT

TOUR = plan([(1, 0, 0, 0.081), (2, 0.15, 0, 0.081), (2, 0, 1.0, 0.076), (2, 0, 0, 0.084)])


class Arena(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.env = BodyEnv()

    def test_every_model_based_controller_finishes_the_tour(self):
        for name in ("pid 20 2 4 8", "clássico 0.05", "nivela 0.05", "mpc 0.05", "nmpc 0.05"):
            with self.subTest(name):
                run = episode(self.env, controller(name), 1, robot=Body(), plan=TOUR)
                self.assertFalse(run["fell"])
                self.assertLess(np.hypot(run["ahead"][-1], run["left"][-1]), 0.05)
                self.assertLessEqual(abs(run["common"]).max(), 1)

    def test_linear_and_nonlinear_plans_agree_near_the_equilibrium(self):
        self.env.reset(seed=0, options=dict(robot=Body(), plan=TOUR))
        now, future = np.array([0.001, 0.0, 0.002, 0.0]), np.zeros((15, 4))
        linear, nonlinear = LinearMPC(self.env, 0.05), NonlinearMPC(self.env, 0.05)
        difference = linear.solve(now, future)[0] - nonlinear.solve(now, future)[0]
        self.assertLess(abs(difference), 0.05 * LIMIT)

    def test_mpc_first_torque_matches_lqr_when_free(self):
        self.env.reset(seed=0, options=dict(robot=Body(), plan=TOUR))
        planner = LinearMPC(self.env, 0.05)
        w, now = planner.weights, np.array([0.002, 0.0, 0.002, 0.0])
        P = w.W[-4:, -4:]
        gain = (w.B @ P @ w.A) / (w.R + w.B @ P @ w.B)
        self.assertAlmostEqual(planner.solve(now, np.zeros((15, 4)))[0], -gain @ now, places=8)

    def test_correction_is_limited_and_zero_keeps_the_classic(self):
        base = lambda env: [0.1, 0.0, -0.2, 0.0]
        np.testing.assert_allclose(Residual(base, np.zeros(4))(None), base(None))
        np.testing.assert_allclose(Residual(base, np.full(4, 9.0))(None) - np.array(base(None)), SHARE)

    def test_zero_correction_repeats_the_classic_episode(self):
        env = ResidualEnv()
        env.reset(seed=3, options=dict(robot=Body(), plan=TOUR))
        for _ in range(200):
            env.step(np.zeros(4))
        run = episode(self.env, controller("clássico {} {}".format(*BASE)), 3, robot=Body(), plan=TOUR)
        np.testing.assert_allclose(env.data.qpos, run["poses"][199], atol=1e-9)


if __name__ == "__main__":
    unittest.main()
