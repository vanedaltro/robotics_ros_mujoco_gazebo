"""Contratos do ambiente da rede única, cadernos 18 e 19."""

import sys
import unittest
import warnings
from math import radians
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from gymnasium.utils.env_checker import check_env

from sim.body_bench import episode
from sim.body_env import LOST, MAX_SPEED, MAX_TURN, Body, BodyEnv, Classic, draw_body, draw_plan, plan, route
from sim.body_terrain import KINDS, BodyTerrainEnv, Leveling, crossing, surface
from sim.legs import LONG, SHORT
from sim.rl_env import LIMIT, TICKS, period
from sim.terrain_env import XS, Scene

TOUR = plan([(1, 0, 0, 0.081), (2, 0.2, 0, 0.081), (2, 0, 1.2, 0.075), (2, 0, 0, 0.085)])


class SingleNetworkEnv(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.env, cls.terrain = BodyEnv(), BodyTerrainEnv()

    def test_follows_gymnasium_api(self):
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            check_env(BodyEnv())
            check_env(BodyTerrainEnv())

    def test_plan_is_smooth_and_bounded(self):
        for seed in range(20):
            rows = draw_plan(np.random.default_rng(seed), 8.0)
            self.assertLessEqual(abs(rows[:, 3]).max(), MAX_SPEED)
            self.assertLessEqual(abs(rows[:, 4]).max(), MAX_TURN)
            self.assertTrue(SHORT <= rows[:, 5].min() and rows[:, 5].max() <= LONG)
            self.assertLess(abs(np.diff(rows[:, 3])).max(), 0.5 * TICKS * period + 1e-12)

    def test_route_reaches_every_stop_without_jumps(self):
        rows = route([(0.4, 0.3, None, 0.075), (0.0, 0.0, 0.0, 0.085)])
        away = np.hypot(rows[:, 0] - 0.4, rows[:, 1] - 0.3)
        self.assertLess(away.min(), 1e-9)
        np.testing.assert_allclose(rows[-1], [0, 0, 0, 0, 0, 0.085], atol=1e-9)
        self.assertLess(np.hypot(*np.diff(rows[:, :2], axis=0).T).max(), 0.21 * TICKS * period)

    def test_terrain_charges_more_for_a_tilted_body(self):
        """Regressão: com o peso do piso plano a rede atravessava o piso inclinado sem usar as pernas."""
        cost = lambda env, degrees: env.LEVEL[0] * degrees**2 / (degrees**2 + np.degrees(env.LEVEL[1]) ** 2)
        self.assertGreater(cost(self.terrain, 3) - cost(self.terrain, 0.5), 2 * (cost(self.env, 3) - cost(self.env, 0.5)))

    def test_classic_does_not_know_the_drawn_robot(self):
        """Regressão: o clássico projetava os ganhos com a massa e o centro de massa sorteados."""
        gains = []
        for robot in (Body(), Body(mass=1.2, com_x=0.004)):
            self.env.reset(seed=0, options=dict(robot=robot))
            schedule = Classic(self.env).schedule
            gains.append(np.r_[schedule.gains.ravel(), schedule.equilibria])
        np.testing.assert_array_equal(*gains)

    def test_same_seed_repeats(self):
        runs = []
        for _ in range(2):
            self.env.reset(seed=7)
            runs.append([self.env.step([0.1, 0, 0, 0])[1] for _ in range(40)])
        self.assertEqual(*runs)

    def test_penalties_never_beat_staying_up(self):
        """Mesmo no pior caso, seguir em pé vale mais que cair."""
        self.env.reset(seed=0, options={"robot": Body(), "plan": TOUR})
        self.env.applied = np.full(2, LIMIT)
        self.env.speed, self.env.truth = 9.0, np.full(6, 9.0)
        reward, _ = self.env._reward(np.array([LOST, LOST, 3.0]), np.full(4, 2.0), False)
        self.assertGreater(reward, 0)

    def test_torque_never_exceeds_limit(self):
        self.env.reset(seed=0, options={"robot": Body(), "plan": TOUR})
        for action in ([1, 1, 0, 0], [-1, 1, 1, 1], [0.9, -1, -1, 1]):
            self.env.step(action)
            self.assertLessEqual(abs(self.env.applied).max(), LIMIT + 1e-12)

    def test_error_is_seen_from_the_robot(self):
        self.env.reset(seed=0, options={"robot": Body(), "plan": TOUR})
        self.env.plan = np.tile([1.0, 0.0, 0.0, 0, 0, 0.081], (10, 1))
        ahead, left, heading = self.env._gap(np.array([0.0, 0.0, radians(90)]))
        np.testing.assert_allclose([ahead, left, heading], [0, -1, -radians(90)], atol=1e-12)

    def test_classic_walks_turns_and_changes_height(self):
        run = episode(self.env, Classic, 0, robot=Body(), plan=TOUR)
        self.assertFalse(run["fell"])
        self.assertLess(abs(run["height"]).max(), 0.0025)  # inclui o atraso da suavização
        self.assertLess(np.degrees(abs(run["heading"][-1])), 1)
        self.assertLess(np.hypot(run["ahead"], run["left"])[-1], 0.03)

    def test_training_starts_away_from_the_goal(self):
        """Sem isso, a rede não aprende a voltar depois de um empurrão."""
        distances = []
        for seed in range(20):
            self.env.reset(seed=seed)
            distances.append(np.hypot(*self.env.plan[0, :2]))
        self.assertGreater(max(distances), 0.10)

    def test_every_terrain_starts_flat(self):
        for kind in KINDS:
            floor = surface(Scene(kind=kind, size=8.0))
            self.assertEqual(abs(floor[:, abs(XS) < 0.1]).max(), 0.0)

    def test_legs_level_the_body_on_a_side_slope(self):
        scene = Scene(Body(), "inclinado", 5.0)
        still, active = (episode(self.terrain, lambda env: kind(env), 0, scene=scene, plan=crossing())
                         for kind in (Classic, Leveling))
        self.assertFalse(still["fell"] or active["fell"])
        self.assertGreater(np.degrees(abs(still["roll"][-60:])).mean(), 3.5)
        self.assertLess(np.degrees(abs(active["roll"][-60:])).mean(), 1.0)


if __name__ == "__main__":
    unittest.main()
