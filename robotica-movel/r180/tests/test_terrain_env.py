"""Contratos do ambiente de terrenos do caderno 16."""

import sys
import unittest
import warnings
from math import radians, tan
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from gymnasium.utils.env_checker import check_env

from sim.rl_env import LIMIT
from sim.terrain_env import DISTANCE, SPEED, XS, YS, Scene, TerrainEnv, draw_scene, ground_speed, heights, target


def run(env, scene):
    env.reset(seed=0, options={"scene": scene})
    done = False
    while not done:
        _, _, fell, late, _ = env.step([0.0, 0.0])
        done = fell or late
    return fell


class Terrain(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.env = TerrainEnv()

    def test_follows_gymnasium_api(self):
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            check_env(TerrainEnv())

    def test_target_is_continuous_and_reaches_the_end(self):
        times = np.arange(0, 8, 0.001)
        position, speed = np.array([target(t) for t in times]).T
        self.assertAlmostEqual(position[-1], DISTANCE)
        self.assertAlmostEqual(speed.max(), SPEED)
        np.testing.assert_allclose(np.gradient(position, times)[1:-1], speed[1:-1], atol=2e-3)

    def test_every_terrain_starts_flat(self):
        for kind in ("plano", "rampa", "lombada", "desigual"):
            surface = heights(Scene(kind=kind, size=10.0))
            self.assertEqual(surface.shape, (len(YS), len(XS)))
            self.assertEqual(abs(surface[:, abs(XS) < 0.1]).max(), 0.0)

    def test_robot_climbs_the_ramp(self):
        self.assertFalse(run(self.env, Scene(kind="rampa", size=10.0)))
        climbed = (self.env.axle[0] - 0.3) * tan(radians(10.0))
        self.assertAlmostEqual(self.env.data.body("wheel_left").xpos[2] - 0.03, climbed, delta=0.003)

    def test_loaded_wheel_wins_when_the_other_spins(self):
        self.assertAlmostEqual(ground_speed(0.2, 0.2, 0.0, 0.0), 0.2)
        self.assertAlmostEqual(ground_speed(0.2, 5.0, 0.0, 0.21), 0.2)
        self.assertAlmostEqual(ground_speed(0.2 - 0.0605, 0.2 + 0.0605, 1.0, 0.2), 0.2, places=6)

    def test_wheel_in_the_air_does_not_bring_the_robot_down(self):
        # Regressão: a média dos encoders disparava com uma roda no ar e o LQR derrubava o robô.
        scene = Scene(kind="lateral", size=2.0)
        self.assertTrue(run(TerrainEnv(check_wheels=False), scene))
        self.assertFalse(run(self.env, scene))

    def test_balance_has_priority_over_heading(self):
        self.env.reset(seed=0, options={"scene": Scene()})
        self.env.request, self.env.turn = 2 * LIMIT, LIMIT
        self.assertEqual(self.env._command(np.array([0.0, 1.0])), (LIMIT, LIMIT))

    def test_staying_up_always_beats_falling(self):
        self.env.reset(seed=0, options={"scene": Scene()})
        self.env.error, self.env.lean = np.array([0.59, 5.0, 0.5, 9.0]), radians(30)
        self.env.side, self.env.applied = np.array([0.5, 9.0, 3.0, 9.0]), (LIMIT, LIMIT)
        self.assertGreater(self.env._reward(np.ones(2), 2 * np.ones(2), False)[0], 0.0)

    def test_same_seed_repeats(self):
        scene = draw_scene(np.random.default_rng(3))
        finals = []
        for _ in range(2):
            run(self.env, scene)
            finals.append(self.env.data.qpos.copy())
            run(self.env, draw_scene(np.random.default_rng(4)))
        np.testing.assert_array_equal(*finals)


if __name__ == "__main__":
    unittest.main()
