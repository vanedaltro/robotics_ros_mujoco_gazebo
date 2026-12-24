import unittest

import numpy as np

from sim.body_env import Body
from sim.imu_env import ImuEnv
from sim.imu_gaps import BRAKE, CASES, COUNT, flawed


def start(gaps, **robot):
    env = flawed(ImuEnv(), gaps)
    env.reset(seed=3, options=dict(robot=Body(**robot)))
    return env


class GapsTest(unittest.TestCase):
    def test_no_gap_changes_nothing(self):
        plain, same = ImuEnv(), flawed(ImuEnv(), CASES["como no treino"])
        for env in (plain, same):
            env.reset(seed=3)
            for _ in range(20):
                env.step(np.array([0.2, 0.1, 0, 0]))
        np.testing.assert_array_equal(plain.data.qpos, same.data.qpos)

    def test_encoder_counts_whole_steps_and_keeps_the_true_wheel(self):
        env = start({"contagem": COUNT})
        env.data.qpos[env.legs.wheel] = 10.6 * COUNT
        env.angles = None
        env._sense()
        np.testing.assert_allclose(env.data.qpos[env.legs.wheel], 10.6 * COUNT, rtol=1e-12)
        coarse = env.angles.copy()
        env.data.qpos[env.legs.wheel] = 10.9 * COUNT  # ainda dentro da mesma contagem
        env._sense()
        np.testing.assert_allclose(env.angles, coarse, atol=1e-9)

    def test_motor_defects_reach_the_model(self):
        env = start({"freio": BRAKE, "atrito seco": 0.002, "atraso": 5})
        self.assertEqual(env.robot.delay, 5)
        np.testing.assert_allclose(env.model.dof_frictionloss[env.wheel_dof], 0.002)
        self.assertTrue(np.all(env.model.dof_damping[env.wheel_dof] > BRAKE))

    def test_uneven_wheels_get_different_torque(self):
        env = start({"rodas diferentes": 0.10})
        env._actuate(np.array([0.4, 0, 0, 0]))
        self.assertAlmostEqual(env.data.ctrl[0] / env.data.ctrl[1], 1.1 / 0.9)


if __name__ == "__main__":
    unittest.main()
