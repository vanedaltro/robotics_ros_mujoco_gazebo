import unittest

import numpy as np

from sim.body_env import Body
from sim.drive import MOTOR, Drive, driven
from sim.imu_env import ImuEnv
from sim.imu_gaps import COUNT


def start(drive, **robot):
    env = driven(ImuEnv(), drive)
    env.reset(seed=3, options=dict(robot=Body(**robot)))
    return env


def wheel_torque(env):
    """Torque do motor na roda: a tensão menos o que a rotação tira."""
    return env.data.ctrl[:2] - MOTOR.back_emf_damping * env.data.qvel[env.wheel_dof]


class DriveTest(unittest.TestCase):
    def test_ideal_compensation_gives_the_asked_torque(self):
        env = start(Drive(encoder=False))
        env.data.qvel[env.wheel_dof] = 8.0
        env._actuate(np.array([0.4, 0.1, 0, 0]))
        np.testing.assert_allclose(wheel_torque(env), env.applied, atol=1e-12)

    def test_weak_motor_loses_only_its_factor_but_weak_battery_loses_more(self):
        for battery, lost in ((False, 0.0), (True, 0.2)):
            env = start(Drive(encoder=False, battery=battery), motor=0.8)
            still = env.model.dof_damping[env.wheel_dof].copy()
            env.data.qvel[env.wheel_dof] = 8.0
            env._actuate(np.array([0.4, 0, 0, 0]))
            brake = still - env.nominal["dof_damping"][env.wheel_dof]
            torque = env.data.ctrl[:2] - brake * 8.0
            np.testing.assert_allclose(torque, 0.8 * env.applied - lost * MOTOR.back_emf_damping * 8.0, atol=1e-9)

    def test_compensation_can_pass_the_torque_limit_but_not_the_battery(self):
        env = start(Drive(encoder=False))
        env.data.qvel[env.wheel_dof] = 8.0
        env._actuate(np.array([1.0, 0, 0, 0]))
        self.assertGreater(env.data.ctrl[0], 0.025)
        self.assertLessEqual(env.data.ctrl[0], env.model.actuator_ctrlrange[0, 1])
        env.data.qvel[env.wheel_dof] = 200.0
        env._actuate(np.array([1.0, 0, 0, 0]))
        self.assertAlmostEqual(env.data.ctrl[0], MOTOR.torque_per_volt * MOTOR.voltage_limit)

    def test_encoder_rate_jumps_by_whole_counts_and_the_filter_softens_it(self):
        rates = []
        for smooth in (0.0, 0.010):
            env = start(Drive(smooth=smooth))
            env.data.qpos[env.legs.wheel] = 0.5 * COUNT
            env.steps = env._encoder()
            env.data.qpos[env.legs.wheel] += COUNT
            rates.append(env._wheel_rate()[0])
        self.assertAlmostEqual(rates[0], COUNT / 0.004)
        self.assertAlmostEqual(rates[1], rates[0] * 4 / 14)

    def test_late_compensation_waits_as_long_as_the_command(self):
        env = start(Drive(encoder=False, late=True), delay=2)
        env.data.qvel[env.wheel_dof] = 8.0
        rates = [env._wheel_rate()[0] for _ in range(3)]
        self.assertEqual(rates, [0.0, 0.0, 8.0])

    def test_known_friction_is_added_in_the_direction_of_the_torque(self):
        env = start(Drive(encoder=False, friction=0.002, known=0.002))
        np.testing.assert_allclose(env.model.dof_frictionloss[env.wheel_dof], 0.002)
        env._actuate(np.array([-0.8, 0, 0, 0]))
        rate = env.data.qvel[env.wheel_dof]
        np.testing.assert_allclose(env.data.ctrl[:2], -0.022 + MOTOR.back_emf_damping * rate, atol=1e-9)


if __name__ == "__main__":
    unittest.main()
