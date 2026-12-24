"""O desligamento de segurança do ESP32, com o mesmo C compilado no computador."""

import ctypes
import shutil
import unittest

import numpy as np

from sim.export_c import classic_header, finalist, header, robot_header
from sim.hil import scenario
from sim.pilotar import Drive
from sim.placa import HALTS, Local
from sim.sensor_bench import theta_eq

from .test_hil import INPUTS, quiet

REQUEST = np.r_[np.zeros(5), 0.081, np.zeros(8)]
SERVO = 0.3
GOOD = np.r_[theta_eq, np.zeros(7), 9.81, 0, 0]  # parado, em pé


@unittest.skipUnless(shutil.which("cc"), "sem compilador C")
class SafetyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.board = Local({"rede_dados.h": header(finalist(INPUTS)), "controle_dados.h": robot_header(),
                           "classicos_dados.h": classic_header()})
        cls.addClassCleanup(cls.board.close)

    def setUp(self):
        self.board.choice, self.noise = 0, np.random.default_rng(0)

    def reading(self, **changes):
        """Uma leitura boa, com o ruído que toda IMU tem. changes troca posições: _0=valor."""
        reading = GOOD.copy()
        reading[:9] += self.noise.normal(0, 1e-3, 9)
        for place, value in changes.items():
            reading[int(place[1:])] = value
        return reading

    def begin(self, **changes):
        return self.board.start(self.reading(**changes), REQUEST, SERVO)

    def go(self, *readings):
        return self.board.advance(readings or [self.reading(), self.reading()], REQUEST)

    def assertOff(self, reply, reason):
        self.assertEqual(HALTS[reply.halt], reason)
        self.assertFalse(np.any(reply.torque) or np.any(reply.action))

    def test_healthy_readings_keep_the_motors_on(self):
        for self.board.choice in range(3):
            self.begin()
            for _ in range(50):
                self.assertEqual(self.go().halt, 0)

    def test_impossible_readings_cut_the_motors_for_every_controller(self):
        wrong = dict(_0=np.nan, _1=40.0, _5=np.inf, _6=200.0, _9=2.5, _10=np.nan)
        for self.board.choice in range(3):
            for place, value in wrong.items():
                self.begin()
                self.assertEqual(self.go().halt, 0)
                self.assertOff(self.go(self.reading(), self.reading(**{place: value})), "sensor")

    def test_frozen_imu_cuts_the_motors_in_less_than_40_ms(self):
        self.begin()
        stuck, steps = self.reading(), 0
        while not (reply := self.go(stuck, stuck)).halt:
            steps += 1
        self.assertOff(reply, "sensor")
        self.assertLessEqual(8 * (steps + 1), 40)

    def test_tilt_cuts_the_motors_only_past_the_limit(self):
        for place, upright in ((0, theta_eq), (2, 0.0)):
            for side in (-1, 1):
                self.begin()
                self.assertEqual(self.go(self.reading(), self.reading(**{f"_{place}": upright + side * 0.51})).halt, 0)
                bad = self.reading(**{f"_{place}": upright + side * 0.54})
                self.assertOff(self.go(self.reading(), bad), "tombou")

    def test_fallen_robot_does_not_even_start(self):
        self.assertOff(self.begin(_0=1.2), "tombou")

    def test_motors_stay_off_until_a_new_start(self):
        self.begin()
        self.go()
        servo = self.go().servo[-1]
        off = self.go(self.reading(_0=np.nan), self.reading())
        np.testing.assert_allclose(off.servo, np.tile(servo, (2, 1)))
        for _ in range(20):
            self.assertOff(self.go(), "sensor")
        self.assertEqual(self.begin().halt, 0)
        reply = self.go()
        self.assertEqual(reply.halt, 0)
        self.assertTrue(np.all(np.isfinite(reply.torque)) and np.any(reply.torque))

    def test_bad_middle_reading_also_cuts(self):
        self.board.choice = 1
        self.begin()
        self.assertOff(self.board.half(self.reading(_1=np.nan)), "sensor")
        self.assertOff(self.go(), "sensor")

    def test_silence_cuts_the_motors_and_the_first_reason_stays(self):
        silence = self.board.code.computador_silencio
        silence.argtypes = (ctypes.c_uint32,)
        self.begin()
        self.assertFalse(silence(400_000))
        self.go()
        self.assertFalse(silence(400_000))  # a mensagem do meio zerou a conta
        self.assertTrue(silence(200_000))
        self.assertOff(self.go(self.reading(_0=np.nan), self.reading()), "atraso")

    def test_exam_robots_that_stay_up_are_never_cut(self):
        """Terreno no tamanho máximo. Só quem passa de 30° pode ser desligado."""
        trials = (0, "rampa", 4), (1, "lombada", 5), (1, "queda", 7), (1, "lateral", 6), (2, "plano", 3)
        for choice, scene, seed in trials:
            env, options = scenario(scene, seed)
            env.reset(seed=seed, options=options)
            self.board.choice, tilt, done = choice, 0.0, False
            reply = self.board.start(env.readings[-1], env.request(), env.command[0])
            while not (done or reply.halt):
                reply = env.obey(self.board, reply)
                tilt = max(tilt, abs(env.read[0] - theta_eq), abs(env.read[2]))
                done = env.outcome[2] or env.outcome[3]
            if reply.halt:
                self.assertEqual(HALTS[reply.halt], "tombou", scene)
                self.assertGreater(tilt, np.radians(29.9), scene)

    def test_sensor_failure_while_driving_is_not_the_controllers_fault(self):
        drive, seen = Drive(self.board, "plano", fast=True), []
        self.addCleanup(drive.panel.line.close)

        def script(env, reply, *_):
            seen.append((drive.attempt, HALTS[reply.halt]))
            if env.count == 100 and drive.attempt == 1:
                drive.heed("falha")
            if drive.attempt == 2 and env.count == 50:
                drive.stop.set()

        drive.panel = quiet(script)
        drive.run()
        self.assertIsNone(drive.error)
        self.assertEqual(drive.panel.falls, [0, 0, 0])
        self.assertIn((1, "sensor"), seen)
        self.assertEqual({halt for attempt, halt in seen if attempt == 2}, {""})


if __name__ == "__main__":
    unittest.main()
