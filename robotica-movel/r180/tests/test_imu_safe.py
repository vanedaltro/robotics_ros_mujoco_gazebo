"""Contratos das cenas novas e do PPO do caderno 24."""

import sys
import unittest
from pathlib import Path
from unittest import mock

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.body_env import BodyEnv
from sim.body_terrain import KINDS, NEW_KINDS, draw_terrain, surface
from sim.imu_safe import FALL_COST, TRIES, SafeEnv
from sim.terrain_env import XS, YS, Scene


def column(x):
    return int(round((x - XS[0]) / (XS[1] - XS[0])))


class GroundTest(unittest.TestCase):
    def test_drop_climbs_slowly_and_falls_in_one_cell(self):
        line = surface(Scene(kind="queda", size=40))[len(YS) // 2]
        self.assertEqual(line[column(0)], 0)
        self.assertAlmostEqual(line.max(), 0.040)
        self.assertAlmostEqual(np.diff(line).min(), -0.040)
        self.assertLess(np.diff(line).max(), 0.004)
        self.assertEqual(line[-1], 0)

    def test_half_ramp_lifts_only_one_side_and_the_sign_picks_it(self):
        for size, side in ((30, YS > 0.02), (-30, YS < -0.02)):
            ground = surface(Scene(kind="meia rampa", size=size))
            self.assertAlmostEqual(ground[side].max(), 0.030)
            self.assertEqual(ground[np.sign(YS) == -np.sign(size)].max(), 0)

    def test_old_draws_do_not_change(self):
        """As provas dos cadernos 19 a 23 dependem da ordem dos sorteios."""
        self.assertFalse(set(NEW_KINDS) & set(KINDS))
        self.assertEqual(len(KINDS), 6)

    def test_half_ramp_uses_both_wheels(self):
        sizes = [draw_terrain(np.random.default_rng(i), 1.0, "meia rampa").size for i in range(40)]
        self.assertTrue(min(sizes) < 0 < max(sizes))


class SafeEnvTest(unittest.TestCase):
    def fall(self, env):
        while True:
            _, reward, fell, late, _ = env.step(np.array([1.0, 0, 0, 0]))
            if fell or late:
                return reward, fell

    def test_fall_costs_more_only_here(self):
        env = SafeEnv()
        env.reset(seed=0)
        reward, fell = self.fall(env)
        self.assertTrue(fell)
        self.assertLess(reward, 2 - FALL_COST)
        self.assertEqual(BodyEnv.FALL_COST, 50)

    def test_hopeless_scene_leaves_the_list(self):
        """Regressão: a lista guardava para sempre cenas que nem o professor vence."""
        env = SafeEnv()
        with mock.patch("sim.imu_safe.AGAIN", 1.0):
            env.reset(seed=0)
            hopeless = env.scene
            for _ in range(TRIES):
                self.assertEqual(env.scene, hopeless)
                self.fall(env)
                env.reset()
            self.assertNotEqual(env.scene, hopeless)


if __name__ == "__main__":
    unittest.main()
