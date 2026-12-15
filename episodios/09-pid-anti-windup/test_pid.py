
import unittest
from pid import PID, metrics, simulate, GRAV, LIMIT


class PidTest(unittest.TestCase):
    def test_positive_and_negative_saturation(self):
        for q in (-.5, .5):
            raw = PID(False).step(0., q, 0.)
            anti = PID(True).step(0., q, 0.)
            self.assertEqual(abs(anti[0]), LIMIT)
            self.assertEqual(anti[0], raw[0])
            self.assertNotEqual(raw[2], 0.)
            self.assertEqual(anti[2], 0.)

    def test_opposite_error_unwinds_integral(self):
        c = PID(True, 1.)
        u, _, i = c.step(0., .05, 0.)
        self.assertEqual(u, LIMIT)
        self.assertAlmostEqual(i, .995)

    def test_unsaturated_control_is_equal(self):
        self.assertEqual(PID(True).step(0., -.05, .05), PID(False).step(0., -.05, .05))

    def test_steady_horizontal_torque(self):
        for enabled in (False, True):
            rows = simulate(enabled)
            self.assertAlmostEqual(rows[-1][1], 0., places=8)
            self.assertAlmostEqual(rows[-1][3], GRAV, places=8)
            self.assertTrue(all(abs(r[3]) <= LIMIT for r in rows))

    def test_fewer_saturated_intervals_and_smaller_overshoot(self):
        raw, anti = (metrics(simulate(b)) for b in (False, True))
        self.assertEqual((raw[2], anti[2]), (14, 7))
        self.assertAlmostEqual(raw[1], 1.12)
        self.assertAlmostEqual(anti[1], .83)
        self.assertLess(anti[0], raw[0])


if __name__ == "__main__":
    unittest.main()
