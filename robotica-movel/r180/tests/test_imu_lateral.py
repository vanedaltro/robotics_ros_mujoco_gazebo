"""Contratos da aula do empurrão lateral."""

import sys
import unittest
from collections import Counter
from pathlib import Path
from unittest import mock

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.body_terrain import HARDEST
from sim.imu_env import StudentEnv, StudentTerrainEnv
from sim.imu_lateral import (AFTER, HOLD, LESSONS, MORE_RAMPS, STEEP, Clean, Legs, Standing, Torque, just_pushed,
                             lesson, show, winnable)
from sim.imu_train import REPEATS
from sim.rl_env import period
from sim.rl_train import FOLDER


class LessonTest(unittest.TestCase):
    def test_half_of_the_trials_are_strong_side_pushes(self):
        drawn = [lesson(np.random.default_rng(i), 8.0) for i in range(300)]
        strong = [o["scene"].size for terrain, o in drawn
                  if terrain and o["scene"].kind == "lateral" and abs(o["scene"].size) >= 0.6 * HARDEST["lateral"]]
        self.assertGreater(len(strong), 120)
        self.assertTrue(min(strong) < 0 < max(strong))

    def test_clean_lesson_has_many_steep_ramps_both_ways(self):
        drawn = [lesson(np.random.default_rng(i), 8.0, MORE_RAMPS, STEEP) for i in range(300)]
        steep = [o["scene"].size for terrain, o in drawn
                 if terrain and o["scene"].kind == "rampa" and abs(o["scene"].size) > 13]
        self.assertGreater(len(steep), 30)
        self.assertTrue(min(steep) < 0 < max(steep))

    def test_teacher_answers_only_right_after_the_push(self):
        env = StudentTerrainEnv()
        options = next(o for t, o in (lesson(np.random.default_rng(i), 8.0) for i in range(50))
                       if t and o["scene"].kind == "lateral")
        env.reset(seed=0, options=options)
        start = options["scene"].push_at
        for moment, expected in ((start - 0.1, False), (start + 0.1, True), (start + AFTER + 0.1, False)):
            env.ticks = round(moment / period)
            self.assertEqual(just_pushed(env), expected)
        self.assertFalse(just_pushed(StudentEnv()))

    def test_only_winnable_scenes_return(self):
        falls = Counter({1: REPEATS, 2: 1, 4: 1})
        self.assertEqual(winnable([1, 2, 3], falls), [2, 4])

    def test_show_returns_one_answer_for_each_reading(self):
        start = FOLDER / "corpo_imu_ppo_1"
        for correction in (Torque, Legs, Standing, Clean):
            seen, answers, _ = show(([(3, 0)], start, (correction, start, start, MORE_RAMPS)))
            self.assertEqual(len(seen), len(answers))
            self.assertEqual(answers.shape[1], 4)

    def test_opposite_legs_hold_still_and_then_move_again(self):
        env = mock.Mock(scene=mock.Mock(kind="lateral", push_at=2.0), action=np.array([0, 0, 0, 0.3]))
        expert = mock.Mock(predict=lambda obs, deterministic: (np.array([0.5, 0.5, 0.5, 0.9]), None))
        correct, old = Legs(env, expert), np.zeros(4)
        for moment, expected in ((1.9, 0), (2.01, 0.3), (2.0 + HOLD - 0.05, 0.3), (2.0 + HOLD + 0.05, 0.9),
                                 (2.0 + AFTER + 0.05, 0)):
            env.ticks = round(moment / period)
            self.assertAlmostEqual(correct(None, old.copy())[3], expected)
            if moment > 2:
                env.action = np.array([0, 0, 0, -0.7])

    def test_standing_changes_only_the_torque_and_only_when_asked_to_stand(self):
        env = StudentTerrainEnv()
        env.reset(seed=0)
        correct, old = Standing(env, None), np.full(4, 0.77)
        env.count = next(i for i, row in enumerate(env.plan) if row[3] > 0)
        np.testing.assert_array_equal(correct(None, old.copy()), old)
        env.count = len(env.plan) - 1
        answer = correct(None, old.copy())
        self.assertNotAlmostEqual(answer[0], 0.77)
        np.testing.assert_array_equal(answer[1:], old[1:])

    def test_clean_uses_the_new_network_only_when_standing(self):
        env = StudentTerrainEnv()
        env.reset(seed=0)
        expert = mock.Mock(predict=lambda obs, deterministic: (np.full(4, 0.5), None))
        correct, old = Clean(env, expert), np.zeros(4)
        env.count = next(i for i, row in enumerate(env.plan) if row[3] > 0)
        np.testing.assert_array_equal(correct(None, old), old)
        env.count = len(env.plan) - 1
        np.testing.assert_array_equal(correct(None, old), np.full(4, 0.5))

    def test_lessons_never_share_scenes(self):
        blocks = [block + seed for _, _, block, *_ in LESSONS.values() for seed in range(3)]
        self.assertEqual(len(blocks), len(set(blocks)))


if __name__ == "__main__":
    unittest.main()
