"""Contratos do treino da rede única, cadernos 18 e 19."""

import sys
import unittest
import warnings
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.body_env import BodyEnv
from sim.body_train import NOISE, new_model
from sim.group_env import GroupVecEnv


class Training(unittest.TestCase):
    def test_servos_explore_less_than_wheels(self):
        """Regressão: com o mesmo desvio nas quatro saídas, o treino travava com 25% a 50% de perdas."""
        warnings.simplefilter("ignore")
        std = new_model(BodyEnv(), 0).policy.log_std.exp().detach().numpy()
        np.testing.assert_allclose(std, np.exp(NOISE), rtol=1e-5)
        self.assertLessEqual(std[2:].max(), 0.05)
        self.assertGreater(std[:2].min(), 5 * std[2:].max())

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
