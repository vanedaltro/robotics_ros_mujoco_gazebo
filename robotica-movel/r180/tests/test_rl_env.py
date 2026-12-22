"""Contratos do ambiente de treino do caderno 15."""

import sys
import unittest
import warnings
from dataclasses import replace
from math import radians
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from gymnasium.utils.env_checker import check_env

from sim.rl_train import controller, episode
from sim.rl_env import LIMIT, RESIDUAL, BalanceEnv, Robot, draw


def run(env, robot, act, seed=0):
    env.reset(seed=seed, options={"robot": robot})
    done, rewards, states = False, [], []
    while not done:
        _, reward, fell, late, _ = env.step(act(env))
        rewards.append(reward)
        states.append(env.truth.copy())
        done = fell or late
    return fell, np.array(rewards), np.array(states)


class TrainingEnv(unittest.TestCase):
    def test_follows_gymnasium_api(self):
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            check_env(BalanceEnv())

    def test_zero_action_is_the_lqr(self):
        fell, _, states = run(BalanceEnv(), replace(Robot(), tilt=radians(4)), lambda env: [0.0])
        self.assertFalse(fell)
        self.assertLess(abs(states[-60:, 0]).max(), 0.002)
        self.assertLess(abs(states[-60:, 2]).max(), radians(0.3))

    def test_correction_and_total_torque_are_limited(self):
        env = BalanceEnv()
        env.reset(seed=0, options={"robot": Robot()})
        env.request = 0.0
        self.assertAlmostEqual(env._command(1.0), RESIDUAL)
        env.request = LIMIT
        self.assertAlmostEqual(env._command(1.0), LIMIT)

    def test_correction_cannot_weaken_the_lqr_in_an_emergency(self):
        # Regressão: limitar o LQR antes da soma deixava a correção tirar 40% do torque na queda.
        env = BalanceEnv()
        env.reset(seed=0, options={"robot": replace(Robot(), tilt=radians(20))})
        self.assertAlmostEqual(env._command(-1.0), LIMIT)

    def test_staying_up_always_beats_falling(self):
        # Regressão: com custo acima do prêmio por passo, cair cedo rendia mais que resistir.
        env = BalanceEnv()
        env.reset(seed=0, options={"robot": Robot()})
        env.truth = np.array([0.99, 5.0, radians(30), 9.0])
        env.applied = LIMIT
        self.assertGreater(env._reward(1.0, 2.0, False)[0], 0.0)

    def test_same_seed_repeats_and_nominal_is_restored(self):
        env, robot = BalanceEnv(), draw(np.random.default_rng(3))
        first = run(env, robot, lambda env: [0.1], seed=5)[2]
        run(env, draw(np.random.default_rng(4)), lambda env: [0.0], seed=6)
        np.testing.assert_array_equal(first, run(env, robot, lambda env: [0.1], seed=5)[2])

    def test_untrained_pure_policy_runs_without_the_lqr(self):
        # Regressão: as etapas do PPO puro eram carregadas com o LQR ligado e nunca caíam.
        env, act = controller("etapas/puro_0k")
        self.assertEqual(env.mode, "puro")
        self.assertTrue(episode(env, act(), replace(Robot(), tilt=radians(3)), 0)["fell"])

    def test_delay_postpones_the_command(self):
        env = BalanceEnv("puro")
        env.reset(seed=0, options={"robot": replace(Robot(), delay=3)})
        env.step([1.0])
        self.assertEqual(env.applied, 0.0)
        env.step([1.0])
        self.assertAlmostEqual(env.applied, LIMIT)


if __name__ == "__main__":
    unittest.main()
