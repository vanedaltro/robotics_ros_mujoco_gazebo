"""Contratos do reforço e do refino com PPO da rede do caderno 22."""

import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim import imu_polish
from sim.imu_polish import MEMORY, HardEnv
from sim.imu_train import HARD, EPISODES, REPEATS, scenario, trials_for


def fall(env):
    """Torque máximo para um lado até a queda."""
    while True:
        _, _, fell, late, _ = env.step(np.array([1.0, 0, 0, 0]))
        if fell or late:
            return fell


class HardEnvTest(unittest.TestCase):
    def test_same_seed_gives_the_same_start(self):
        first, second = HardEnv().reset(seed=3)[0], HardEnv().reset(seed=3)[0]
        np.testing.assert_array_equal(first, second)

    def test_a_lost_scene_comes_back_once_and_the_memory_is_limited(self):
        env = HardEnv()
        env.reset(seed=0)
        self.assertTrue(fall(env))
        lost = env.scene
        self.assertEqual(env.lost, [lost])
        chance, imu_polish.AGAIN = imu_polish.AGAIN, 1.0
        try:
            env.reset()
            self.assertEqual(env.scene, lost)
            fall(env)
            self.assertEqual(env.lost, [lost])
        finally:
            imu_polish.AGAIN = chance
        env.lost = list(range(-MEMORY, 0))
        env.scene = 1
        fall(env)
        self.assertEqual(len(env.lost), MEMORY)
        self.assertEqual(env.lost[-1], 1)


class TrialsTest(unittest.TestCase):
    def test_lost_scenes_return_with_other_noise(self):
        trials = trials_for(2, 100, [7, 8])
        self.assertEqual(len(trials), EPISODES + 2 * REPEATS)
        self.assertEqual(len(set(trials)), len(trials))
        self.assertEqual({seed for seed, noise in trials if noise}, {7, 8})

    def test_reinforcement_has_more_ramps_than_the_first_training(self):
        def ramps(kinds):
            drawn = [scenario(np.random.default_rng(i), 8.0, kinds) for i in range(400)]
            return sum(terrain and options["scene"].kind == "rampa" for terrain, options in drawn)

        self.assertGreater(ramps(HARD), 2 * ramps(None))


if __name__ == "__main__":
    unittest.main()
