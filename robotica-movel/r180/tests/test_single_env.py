"""Contratos da rede única do caderno 21."""

import sys
import unittest
from pathlib import Path

import numpy as np
from stable_baselines3 import PPO

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.body_bench import controller, episode
from sim.body_env import Body, BodyEnv, plan
from sim.rl_train import FOLDER
from sim.single_env import SingleEnv, Teacher

STILL = plan([(6, 0, 0, 0.081)])
TILTED = Body(com_x=0.002)


class SingleTest(unittest.TestCase):
    def test_sum_removes_the_offset_of_an_unknown_mass_center(self):
        """Regressão: com o sinal trocado, a soma empurrava o robô para longe do ponto."""
        plain, summed = [abs(episode(BodyEnv(), controller(name), 0, robot=TILTED, plan=STILL)["ahead"][-60:].mean())
                         for name in ("clássico 0.03 0.003", "clássico+soma")]
        self.assertGreater(plain, 0.01)
        self.assertLess(summed, 0.7 * plain)

    def test_input_repeats_the_basic_reading_and_adds_the_sum(self):
        env = SingleEnv()
        obs, _ = env.reset(seed=0)
        self.assertEqual(obs.shape, env.observation_space.shape)
        for _ in range(20):
            obs = env.step(np.zeros(4))[0]
        np.testing.assert_array_equal(obs[:48], env.basic())
        self.assertGreater(abs(obs[48:51]).max(), 0)

    def test_position_penalty_keeps_growing_up_to_ten_centimetres(self):
        env = SingleEnv()
        env.reset(seed=0)
        values = [env._reward(np.array([far, 0, 0]), np.zeros(4), False)[1]["posição"] for far in (0, .02, .05, .1)]
        self.assertTrue(all(np.diff(values) < -0.05))
        self.assertAlmostEqual(env._reward(np.array([.4, 0, 0]), np.zeros(4), False)[1]["posição"], -0.35, places=3)

    def test_teacher_stays_up(self):
        network = PPO.load(FOLDER / "corpo_0", device="cpu")
        run = episode(SingleEnv(), lambda env: Teacher(env, network), 0, robot=TILTED, plan=STILL)
        self.assertFalse(run["fell"])


if __name__ == "__main__":
    unittest.main()
