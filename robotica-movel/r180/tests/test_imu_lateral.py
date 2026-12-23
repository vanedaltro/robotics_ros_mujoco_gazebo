"""Contratos da aula do empurrão lateral."""

import sys
import unittest
from collections import Counter
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.body_terrain import HARDEST
from sim.imu_env import StudentEnv, StudentTerrainEnv
from sim.imu_lateral import AFTER, just_pushed, lesson, show, winnable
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
        seen, answers, _ = show(([(3, 0)], start, start))
        self.assertEqual(len(seen), len(answers))
        self.assertEqual(answers.shape[1], 4)


if __name__ == "__main__":
    unittest.main()
