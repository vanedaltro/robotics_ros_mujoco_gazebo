"""Contratos da memória e do currículo do caderno 21."""

import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.body_bench import controller
from sim.body_env import Body, BodyEnv, plan
from sim.memory_env import DOWN, HIGHEST, LOWEST, PAST, SPACING, SPAN, UP, CurriculumEnv, MemoryCurriculumEnv, MemoryEnv
from sim.rl_env import TICKS, period

STILL = plan([(4, 0, 0, 0.081)])


class MemoryTest(unittest.TestCase):
    def test_total_is_the_sum_of_the_measured_error(self):
        env, act = MemoryEnv(), controller("clássico 0.05")
        env.reset(seed=0, options=dict(robot=Body(com_x=0.002), plan=STILL))
        act, errors = act(env), []
        for _ in range(200):
            obs = env.step(act)[0]
            errors.append(env.error.copy())
        np.testing.assert_allclose(env.total, np.sum(errors, 0) * TICKS * period, atol=1e-9)
        np.testing.assert_allclose(obs[-3:], env.total / SPAN, atol=1e-6)

    def test_past_is_half_a_second_and_ordered(self):
        env = MemoryEnv()
        act = controller("clássico 0.05")
        env.reset(seed=0, options=dict(robot=Body(), plan=STILL))
        act, seen = act(env), []
        for _ in range(150):
            obs = env.step(act)[0]
            seen.append(env.frames[-1].copy())
        spaced = obs[48:48 + 16 * PAST].reshape(PAST, 16)
        expected = np.clip(np.array(seen[-SPACING * PAST:][::SPACING]), -10, 10)
        np.testing.assert_allclose(spaced, expected, atol=1e-5)

    def test_memory_is_cleared_and_does_not_change_the_physics(self):
        plain, memory = BodyEnv(), MemoryEnv()
        for env in (plain, memory):
            env.reset(seed=5)
            for _ in range(50):
                env.step(np.array([0.1, 0.05, 0.2, 0.0]))
        np.testing.assert_array_equal(plain.data.qpos, memory.data.qpos)
        memory.reset(seed=5)
        self.assertEqual(abs(memory.total).max(), 0)


class CurriculumTest(unittest.TestCase):
    def test_level_rises_with_success_falls_with_failure_and_stays_in_range(self):
        env = CurriculumEnv()
        env.reset(seed=0)
        env.survived = True
        env.reset()
        self.assertAlmostEqual(env.level, LOWEST + UP)
        for survived, limit in ((True, HIGHEST), (False, LOWEST)):
            for _ in range(80):
                env.survived = survived
                env.reset()
                self.assertTrue(0 <= env.amount <= env.level)
            self.assertAlmostEqual(env.level, limit)

    def test_same_seed_draws_the_same_robot(self):
        first, second = CurriculumEnv(), CurriculumEnv()
        first.reset(seed=9)
        second.reset(seed=9)
        self.assertEqual((first.amount, first.robot), (second.amount, second.robot))

    def test_a_fall_is_noticed(self):
        env = MemoryCurriculumEnv()
        env.reset(seed=0)
        env.level, ended = 1.0, False
        while not ended:
            _, _, fell, late, _ = env.step(np.array([1.0, 0, 0, 0]))
            ended = fell or late
        env.reset()
        self.assertAlmostEqual(env.level, 1.0 - DOWN)


if __name__ == "__main__":
    unittest.main()
