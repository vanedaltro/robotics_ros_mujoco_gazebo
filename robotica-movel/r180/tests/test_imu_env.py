"""Contratos do acelerômetro do caderno 22."""

import sys
import unittest
from pathlib import Path

import mujoco as mj
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.body_bench import episode
from sim.body_env import Body, Classic, plan
from sim.imu_env import ACCEL_BIAS, GRAVITY, GyroLQR, ImuEnv, SpeedFilter, StudentEnv
from sim.imu_teacher import KnowingMPC, Teacher, TrueState
from sim.rl_env import period

STILL = plan([(4, 0, 0, 0.081)])
MOVE = plan([(0.5, 0, 0, 0.081), (2.0, 0.2, 0, 0.081), (1.0, 0, 0, 0.081)])


def axle_speed(env):
    """Velocidade verdadeira do eixo na direção do robô."""
    speeds = []
    for body in env.legs.wheel_body:
        twist = np.zeros(6)
        mj.mj_objectVelocity(env.model, env.data, mj.mjtObj.mjOBJ_XBODY, int(body), twist, 0)
        speeds.append(twist[3:5] @ [np.cos(env.truth[4]), np.sin(env.truth[4])])
    return float(np.mean(speeds))


def speed_errors(env, robot, path, seed=0):
    errors = []

    def make(world):
        control = Classic(world, 0.03, 0.003)

        def act(world):
            errors.append(world.speed - axle_speed(world))
            return control(world)

        return act

    episode(env, make, seed, robot=robot, plan=path)
    return np.array(errors)


class FilterTest(unittest.TestCase):
    def test_a_slipping_wheel_does_not_move_the_estimate(self):
        filt = SpeedFilter()
        for _ in range(100):
            filt(0.0, 0.0)
        slip = [filt(1.0, 0.0) for _ in range(50)]  # 0,2 s de roda disparada, sem aceleração
        self.assertLess(max(np.abs(slip)), 0.01)

    def test_a_long_disagreement_returns_to_the_wheels(self):
        filt = SpeedFilter()
        filt(0.0, 0.0)
        self.assertAlmostEqual([filt(0.5, 0.0) for _ in range(500)][-1], 0.5, delta=0.02)

    def test_learns_the_fixed_offset_of_the_sensor(self):
        filt = SpeedFilter()
        speeds = [filt(0.0, ACCEL_BIAS) for _ in range(1000)]
        self.assertLess(abs(speeds[-1]), 0.002)
        self.assertAlmostEqual(filt.bias, ACCEL_BIAS, delta=0.02)


class ImuTest(unittest.TestCase):
    def test_board_at_rest_feels_only_gravity(self):
        env = ImuEnv()
        env.reset(seed=0, options=dict(robot=Body(), plan=STILL))
        control = Classic(env, 0.03, 0.003)
        for _ in range(300):
            env.step(control)
        self.assertAlmostEqual(np.linalg.norm(env.felt), GRAVITY, delta=0.1)

    def test_speed_matches_the_axle_with_noise_and_offset(self):
        errors = speed_errors(ImuEnv(), Body(noise=1.0, pitch_bias=0.01), MOVE)
        after_start = errors[round(1 / period):]
        self.assertLess(np.sqrt(np.mean(after_start**2)), 0.015)

    def test_position_still_comes_from_the_wheels(self):
        """Regressão: somar a velocidade combinada levava o desvio do sensor para a posição."""
        env = ImuEnv()
        episode(env, lambda world: Classic(world, 0.03, 0.003), 0, robot=Body(noise=1.0), plan=MOVE)
        self.assertLess(np.hypot(*(env.pose - env.true_pose())[:2]), 0.008)

    def test_extra_gyro_weight_is_the_speed_of_a_higher_point(self):
        env = ImuEnv()
        env.reset(seed=0)
        plain, higher = Classic(env, 0.03, 0.003).state(env, 0.0), GyroLQR(env, lever=0.06).state(env, 0.0)
        self.assertAlmostEqual(higher[1] - plain[1], 0.06 * env.read[1])
        np.testing.assert_array_equal(higher[[0, 2, 3]], plain[[0, 2, 3]])


class TeacherTest(unittest.TestCase):
    def test_predicts_the_speed_across_the_delay(self):
        """Regressão: o MPC trocava a velocidade prevista pela atual e perdia parte da compensação."""
        env = ImuEnv()
        env.reset(seed=0, options=dict(robot=Body(delay=3), plan=STILL))
        teacher = KnowingMPC(env)
        idle = teacher.now(TrueState(env))
        for pair in env.queue:
            pair += 0.05
        pushed = teacher.now(TrueState(env))
        self.assertGreater(pushed[1] - idle[1], 0.01)

    def test_teacher_rests_on_the_point_even_when_the_robot_is_out_of_design(self):
        """Regressão: o equilíbrio da tabela ignorava que a perna cede, e o professor parava a 4 mm do ponto."""
        for robot in (Body(), Body(mass=1.2, com_x=0.002, motor=0.8, delay=3, noise=1.0, pitch_bias=0.01)):
            run = episode(ImuEnv(), Teacher, 0, robot=robot, plan=STILL)
            self.assertFalse(run["fell"])
            self.assertLess(np.abs(run["ahead"][-60:]).mean(), 0.002)

    def test_level_answer_does_not_depend_on_the_previous_action(self):
        """Regressão: a resposta era a ação anterior mais um incremento. O aluno só a repetia e deixava o corpo torto."""
        env = ImuEnv()
        env.reset(seed=0, options=dict(robot=Body(), plan=STILL))
        teacher = Teacher(env)
        env.truth[2] = 0.02
        first = teacher.level(env)
        env.action[3] += 0.3
        self.assertEqual(teacher.level(env), first)

    def test_level_answer_straightens_a_body_with_uneven_legs(self):
        run = episode(ImuEnv(), Teacher, 0, robot=Body(trim=(0.03, -0.03)), plan=STILL)
        self.assertLess(np.degrees(np.abs(run["roll"][-60:]).max()), 0.1)


class StudentTest(unittest.TestCase):
    def test_input_has_the_past_and_the_next_requests(self):
        env = StudentEnv()
        obs, _ = env.reset(seed=0, options=dict(robot=Body(), plan=MOVE))
        self.assertEqual(obs.shape, env.observation_space.shape)
        np.testing.assert_array_equal(obs[-8:], 0)
        for _ in range(60):  # 0,48 s: a partida em 0,5 s já aparece no pedido futuro
            obs = env.step(np.zeros(4))[0]
        self.assertGreater(obs[-2], 0)
        self.assertEqual(env.target()[3], 0)


if __name__ == "__main__":
    unittest.main()
