import unittest

import mujoco as mj
import numpy as np

from sim.body_bench import controller
from sim.body_env import LIMIT, Body, BodyEnv, draw_body
from sim.body_terrain import HARDEST
from sim.drive import MOTOR
from sim.imu_exam import toughest
from sim.imu_gaps import COUNT
from sim.imu_teacher import Teacher
from sim.pilotar import PARK, Drive, Pilot, drive_world
from sim.placa import silence
from sim.real_env import (
    PEAK,
    STEADY,
    TYPICAL,
    Defects,
    RealEnv,
    RealImuTerrainEnv,
    RealTerrainEnv,
    draw_defects,
    real_world,
)
from sim.real_ppo import RealSafeEnv
from sim.real_train import DIFFERENT, RANGE, RealTeacher, varied


def start(defects=Defects(), **robot):
    env = RealEnv()
    env.reset(seed=3, options=dict(robot=Body(**robot), defects=defects))
    return env


def wheel_torque(env):
    """O que sobra da tensão depois do que a rotação tira."""
    return env.data.ctrl[:2] - env.winding * MOTOR.back_emf_damping * env.data.qvel[env.wheel_dof]


class RealTest(unittest.TestCase):
    def test_without_defects_the_wheel_gets_the_asked_torque(self):
        env = start()
        env.data.qvel[env.wheel_dof] = env.rate = np.full(2, 8.0)
        env._actuate(np.array([0.4, 0.1, 0, 0]))
        np.testing.assert_allclose(wheel_torque(env), env.applied, atol=1e-12)

    def test_each_defect_changes_the_force_as_expected(self):
        env = start(Defects(battery=0.9))
        env._actuate(np.array([0.4, 0, 0, 0]))
        np.testing.assert_allclose(env.data.ctrl[:2], 0.9 * (env.applied + MOTOR.back_emf_damping * env.rate))
        env = start(Defects(uneven=0.1))
        env.rate[:] = 0
        env._actuate(np.array([0.4, 0, 0, 0]))
        self.assertAlmostEqual(env.data.ctrl[0] / env.data.ctrl[1], 1.1 / 0.9)
        env = start(Defects(friction=0.003))
        np.testing.assert_allclose(env.model.dof_frictionloss[env.wheel_dof], 0.003)
        self.assertEqual(len(start(Defects(delay=2), delay=1).queue), 3)

    def test_torque_below_the_friction_does_not_move_the_wheel(self):
        """Com o ajuste padrão do MuJoCo ela girava devagar."""
        moved = []
        for friction in (0.0, 0.004):
            env = start(Defects(friction=friction))
            env.data.qpos[2] += 0.5  # no ar
            env.data.qvel[:] = 0
            env.model.opt.gravity[:] = 0
            before = env.data.qpos[env.legs.wheel].copy()
            for _ in range(50):
                env.data.ctrl[:2] = 0.003
                mj.mj_step(env.model, env.data)
            moved.append(abs(env.data.qpos[env.legs.wheel] - before).max())
        self.assertGreater(moved[0], 0.05)
        self.assertLess(moved[1], 0.001)

    def test_encoder_only_counts_whole_steps_and_the_true_angle_comes_back(self):
        env = start()
        env.data.qpos[env.legs.wheel] = 10.4 * COUNT
        env._sense()
        env.data.qpos[env.legs.wheel] = 11.2 * COUNT
        env._sense()
        np.testing.assert_allclose(env.rate, COUNT / 0.004)
        np.testing.assert_allclose(env.data.qpos[env.legs.wheel], 11.2 * COUNT)

    def test_same_scene_gives_the_same_defects_to_every_controller(self):
        options, seen = toughest(5, 1.0, "rampa"), []
        for kind in (RealTerrainEnv, RealImuTerrainEnv):
            env = kind()
            for seed in (1, 2):
                env.reset(seed=seed, options=options)
                seen.append(env.defects)
        self.assertEqual(len(set(seen)), 1)

    def test_draw_covers_the_range_and_the_nominal_robot_is_perfect(self):
        drawn = [draw_defects(draw_body(np.random.default_rng(i))) for i in range(300)]
        friction, battery = (np.array([getattr(d, name) for d in drawn]) for name in ("friction", "battery"))
        self.assertTrue(friction.min() < 0.0004 and 0.0036 < friction.max() <= 0.004)
        self.assertTrue(battery.min() < 0.95 and battery.max() > 1.05)
        self.assertEqual({d.delay for d in drawn}, {0, 1, 2})
        self.assertEqual(draw_defects(Body()), Defects())

    def test_teacher_adds_what_the_firmware_does_not_compensate(self):
        env = start(Defects(friction=0.003))
        with_friction = RealTeacher(env)(env)[0]
        env.defects = Defects()
        without = RealTeacher(env)(env)[0]
        self.assertAlmostEqual(with_friction - without, 0.003 * np.tanh(0.025 * without / 0.001) / 0.025, places=5)

    def test_teacher_survives_the_steps_where_the_old_one_fell(self):
        def falls(make):
            env, fallen = RealTerrainEnv(), []
            for seed in range(10):
                env.reset(seed=seed, options=toughest(seed, 1.0, "queda"))
                teacher, done = make(env), False
                while not done:
                    _, _, fell, late, _ = env.step(teacher(env))
                    done = fell or late
                fallen.append(fell)
            return sum(fallen)

        old = falls(lambda env: Teacher(env, distance=0.0125, effort=0.005, reach=0.04))
        self.assertLess(falls(RealTeacher), old)

    def test_short_peaks_are_allowed_and_long_effort_falls_to_the_steady_torque(self):
        env, asked = start(), []
        for _ in range(1500):
            env._actuate(np.array([2 * env.PEAK, 0, 0, 0]))
            asked.append(env.applied[0])
        self.assertAlmostEqual(asked[0], PEAK)
        self.assertGreater(np.sum(np.array(asked) > 0.99 * PEAK) * 0.004, 1.0)  # s no pico
        self.assertLess(asked[-1], 1.15 * STEADY)
        self.assertLessEqual(env.heat, 1.0)
        for _ in range(1000):
            env._actuate(np.zeros(4))
        self.assertAlmostEqual(env.wheel_limit(), PEAK)

    def test_turning_never_pushes_a_wheel_past_the_limit(self):
        env = start()
        for action in ([1.4, 1, 0, 0], [-1.4, 1, 0, 0], [0.9, -1, 0, 0]):
            env._actuate(np.array(action))
            self.assertLessEqual(np.abs(env.applied).max(), env.wheel_limit() + 1e-12)

    def test_every_classic_can_use_the_whole_peak(self):
        for name in ("imu giro+soma 0.03 0.0035 0.03", "imu mpc+soma", "imu pid 36 1.2 4 6"):
            env = real_world(name)
            env.reset(seed=0)
            env.read[0], env.read[1] = 0.6, 5.0  # muito inclinado e caindo
            torque = abs(controller(name)(env)(env)[0])
            self.assertAlmostEqual(torque, env.PEAK, places=2, msg=name)  # o motor já esquentou um pouco

    def test_only_the_realistic_robot_has_peaks(self):
        self.assertEqual(BodyEnv().action_space.high[0], 1)
        self.assertAlmostEqual(float(RealEnv().action_space.high[0]), PEAK / LIMIT, places=6)

    def test_driving_simulator_can_have_the_defects(self):
        for real in (False, True):
            env = drive_world(PARK, real)(Pilot())
            env.reset(seed=1, options=dict(robot=Body(noise=1.0), plan=np.zeros((1, 6)) + 0.081, defects=TYPICAL))
            env.orders = silence(env.command)._replace(torque=np.full((2, 2), 0.01))
            for _ in range(3):
                env._actuate(np.zeros(4))
                env.ticks += 1
            self.assertEqual(env.model.dof_frictionloss[env.wheel_dof[0]] > 0, real)
            self.assertEqual(env.data.ctrl[0] != env.data.ctrl[1], real)

    def test_pilot_flag_reaches_the_world(self):
        class Quiet:
            choice, name = 0, "nenhuma"

        drive = Drive(Quiet(), fast=True, real=True)
        self.addCleanup(drive.panel.line.close)
        self.assertIs(drive.world, drive_world(PARK, True))

    def test_a_quarter_of_the_training_has_very_different_robots(self):
        def draws(draw):
            return [draw(np.random.default_rng(seed)) for seed in range(800)]

        scenes = draws(lambda rng: varied(rng, 8.0))
        far = [not terrain and options["robot"].noise >= RANGE[0] for terrain, options in scenes]
        self.assertGreaterEqual(np.mean(far), DIFFERENT - 0.04)
        self.assertLessEqual(np.mean(far), DIFFERENT + 0.15)  # o sorteio de sempre também traz alguns
        self.assertTrue(any(terrain for terrain, _ in scenes))
        env = RealSafeEnv()  # o PPO treina com o mesmo sorteio
        same = draws(env.draw)
        self.assertEqual([terrain for terrain, _ in same], [terrain for terrain, _ in scenes])

    def test_training_often_has_steps_and_ramps_as_large_as_the_exam(self):
        scenes = [varied(np.random.default_rng(seed), 8.0) for seed in range(800)]
        for kind in ("queda", "rampa"):
            large = [terrain and options["scene"].kind == kind and abs(options["scene"].size) >= 0.9 * HARDEST[kind]
                     for terrain, options in scenes]
            self.assertGreater(np.mean(large), 0.05, kind)


if __name__ == "__main__":
    unittest.main()
