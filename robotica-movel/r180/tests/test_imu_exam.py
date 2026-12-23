"""Contratos da prova final do caderno 24."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.body_terrain import HARDEST
from sim.imu_exam import compare, sign_test, toughest


class CompareTest(unittest.TestCase):
    def test_sign_test_uses_only_the_disagreements(self):
        self.assertEqual(sign_test(0, 0), 1.0)
        self.assertEqual(sign_test(3, 3), 1.0)
        self.assertAlmostEqual(sign_test(0, 6), 2 / 64)

    def test_position_ignores_whoever_fell(self):
        ours = [(False, 10.0), (False, 12.0), (True, 900.0), (False, 14.0)]
        theirs = [(False, 20.0), (False, 21.0), (False, 20.0), (True, 700.0)]
        result = compare(ours, theirs)
        self.assertEqual((result["quedas"], result["so_ele"], result["so_outro"]), (1, 1, 1))
        self.assertAlmostEqual(result["mm"], 12.0)
        self.assertAlmostEqual(result["troca"], -9.5)


class HardestTest(unittest.TestCase):
    def test_terrain_is_always_the_largest(self):
        sizes = {abs(toughest(seed, 1.0, "meia rampa")["scene"].size) for seed in range(20)}
        self.assertEqual(sizes, {HARDEST["meia rampa"]})


if __name__ == "__main__":
    unittest.main()
