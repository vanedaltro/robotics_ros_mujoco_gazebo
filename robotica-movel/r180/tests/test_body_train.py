"""Contratos do treino da rede única, cadernos 18 e 19."""

import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.body_bench import controller, episode, world
from sim.body_env import Body, BodyEnv, plan
from sim.body_train import NOISE
from sim.group_env import GroupVecEnv
from sim.rl_train import FOLDER


class Training(unittest.TestCase):
    def test_noise_on_servos_barely_moves_the_legs(self):
        """Regressão: sem suavização, o ruído de exploração nos servos sacudia o corpo e o treino travava."""
        env = BodyEnv()
        env.reset(seed=0, options=dict(robot=Body(), plan=plan([(2, 0, 0, 0.081)])))
        start, rng, moves = env.command.copy(), np.random.default_rng(0), []
        for _ in range(200):
            before = env.command.copy()
            env._actuate(np.r_[0, 0, env.action[2:] + np.exp(NOISE[2:]) * rng.standard_normal(2)])
            moves.append(abs(env.command - before).max())
        self.assertLess(np.degrees(np.mean(moves)), 0.3)
        self.assertGreater(np.degrees(abs(env.command - start).max()), 0)

    def test_trained_networks_follow_the_height(self):
        """Regressão: uma rede manteve 80 mm para qualquer pedido, e o erro médio de 2,7 mm escondeu isso."""
        for path in sorted(FOLDER.glob("corpo_*.zip")):
            with self.subTest(path.stem):
                env = world(path.stem)
                low, high = [episode(env, controller(path.stem), 0, robot=Body(), plan=plan([(3, 0, 0, length)]))
                             for length in (0.074, 0.085)]
                self.assertFalse(low["fell"] or high["fell"])
                self.assertGreater(high["length"][-60:].mean() - low["length"][-60:].mean(), 0.008)

    def test_group_runs_every_robot(self):
        env = GroupVecEnv([BodyEnv] * 2, 2)
        try:
            env.seed(0)
            self.assertEqual(env.reset().shape, (4, 48))
            obs, rewards, dones, infos = env.step(np.zeros((4, 4)))
            self.assertEqual((len(rewards), len(dones), len(infos)), (4, 4, 4))
            self.assertGreater(np.std(obs, axis=0).max(), 0)
        finally:
            env.close()


if __name__ == "__main__":
    unittest.main()
