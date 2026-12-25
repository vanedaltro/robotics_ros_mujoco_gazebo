import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

import numpy as np
import torch
from stable_baselines3 import PPO
from stable_baselines3.common.vec_env import DummyVecEnv

from sim.imu_train import new_model as plain_model
from sim.real_env import Defects, RealEnv
from sim.real_ppo import ANCHOR, FALL_COST, FALL_MM, RealSafeEnv, grade, new_model, save_plain, whole_returns


class RealPPOTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        cls.folder = Path(folder.name)
        plain_model(7, RealEnv()).save(cls.folder / "start")
        cls.obs = torch.randn(16, plain_model(0).observation_space.shape[0])

    def model(self):
        return new_model(DummyVecEnv([RealSafeEnv]), 0, self.folder / "start", rollout=64)

    def test_trains_with_the_torque_peak_of_the_real_robot(self):
        env, top = RealSafeEnv(), RealEnv().action_space.high
        self.assertGreater(top[0], 1)
        for space in (env.action_space, env.flat.action_space, env.rough.action_space, self.model().action_space):
            np.testing.assert_array_equal(space.high, top)

    def test_starts_as_the_given_network_at_distance_zero(self):
        model, start = self.model(), PPO.load(self.folder / "start", device="cpu")
        np.testing.assert_allclose(model.predict(self.obs.numpy(), deterministic=True)[0],
                                   start.predict(self.obs.numpy(), deterministic=True)[0])
        self.assertEqual(float(model.policy.distance(self.obs).abs().max()), 0)

    def test_distance_is_the_divergence_between_the_two_policies(self):
        policy = self.model().policy
        policy.action_net.bias.data += 0.05
        now, before = (p.get_distribution(self.obs).distribution for p in (policy, policy.start[0]))
        divergence = torch.distributions.kl_divergence(now, before).sum(dim=1)
        torch.testing.assert_close(policy.distance(self.obs), divergence)
        _, _, instead = policy.evaluate_actions(self.obs, now.mean)
        torch.testing.assert_close(instead, -divergence)

    def test_price_falls_and_pulls_back_to_the_start(self):
        model = self.model()
        model.learn(64)
        self.assertAlmostEqual(model.ent_coef, 0.1 * ANCHOR)
        policy = model.policy
        policy.action_net.bias.data += 0.05
        before = policy.distance(self.obs).mean()
        optimizer = torch.optim.Adam(policy.action_net.parameters(), 1e-3)
        for _ in range(20):
            optimizer.zero_grad()
            policy.distance(self.obs).mean().backward()
            optimizer.step()
        self.assertLess(float(policy.distance(self.obs).mean()), float(before) / 2)

    def test_critic_target_is_the_whole_trial_and_ignores_its_own_guesses(self):
        # Dois ensaios: o primeiro acaba no passo 1, e o segundo passa do fim da rodada, onde o crítico calcula 10
        buffer = SimpleNamespace(gamma=0.5, rewards=np.array([[1.0], [2.0], [4.0], [8.0]]),
                                 episode_starts=np.array([[1.0], [0.0], [1.0], [0.0]]),
                                 returns=np.array([[-99.0], [-99.0], [-99.0], [8 + 0.5 * 10]]))
        np.testing.assert_allclose(whole_returns(buffer), [[2.0], [2.0], [10.5], [13.0]])

    def test_critic_learns_alone_and_from_recent_rollouts(self):
        model = self.model()
        model.learn(64 * 6)
        self.assertEqual(len(model.memory), 5)
        model.policy.value_net.bias.data += 3
        obs, target = model.memory[-1]
        before = {name: w.clone() for name, w in model.policy.named_parameters()}

        def miss():
            return float(torch.nn.functional.mse_loss(model.policy.predict_values(obs), target).detach())

        first = miss()
        for _ in range(200):
            model.train_critic()
        self.assertLess(miss(), first / 2)
        for name, weight in model.policy.named_parameters():
            self.assertEqual(torch.equal(weight, before[name]), "value" not in name, name)

    def test_model_with_critic_can_be_saved(self):
        model = self.model()
        model.learn(64)
        model.save(self.folder / "stage")
        again = PPO.load(self.folder / "stage", device="cpu")
        np.testing.assert_allclose(again.predict(self.obs.numpy(), deterministic=True)[0],
                                   model.predict(self.obs.numpy(), deterministic=True)[0])

    def test_saved_network_is_plain_and_acts_the_same(self):
        model = self.model()
        model.policy.action_net.bias.data += 0.05
        save_plain(model.policy, self.folder / "plain")
        plain = PPO.load(self.folder / "plain", device="cpu")
        self.assertIs(type(plain), PPO)
        self.assertNotIsInstance(plain.policy, type(model.policy))
        np.testing.assert_allclose(plain.predict(self.obs.numpy(), deterministic=True)[0],
                                   model.predict(self.obs.numpy(), deterministic=True)[0])

    def test_training_robot_has_defects_and_falls_are_expensive(self):
        env, seen = RealSafeEnv(), set()
        for seed in range(8):
            env.reset(seed=seed)
            seen.add(env.env.defects)
            self.assertEqual(env.env.FALL_COST, FALL_COST)
        self.assertGreater(len(seen - {Defects()}), 5)

    def test_grade_charges_for_falls(self):
        self.assertEqual(grade(dict(a=[(False, 30.0), (True, 5.0)], b=[(False, 10.0), (False, 0.0)])),
                         (30 + FALL_MM + 10) / 4)


if __name__ == "__main__":
    unittest.main()
