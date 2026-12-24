import unittest

import numpy as np
from stable_baselines3 import PPO

from sim.imu_gaps import NETWORK
from sim.quantize import Bits, Quantized, best_exponent, exponents, forward, layers, leveling, rounded, signals
from sim.rl_train import FOLDER

INPUTS = np.random.default_rng(0).normal(0, 1, (200, 296)).astype(np.float32)


class QuantizeTest(unittest.TestCase):
    def test_unrounded_network_matches_the_original(self):
        original = PPO.load(FOLDER / NETWORK, device="cpu").predict(INPUTS, deterministic=True)[0]
        np.testing.assert_allclose(Quantized(Bits(), {}).predict(INPUTS)[0], original, atol=1e-4)

    def test_leveling_alone_does_not_change_the_network(self):
        same = Quantized(Bits(level=True), {})
        np.testing.assert_allclose(same.act(INPUTS), forward(INPUTS, layers()), atol=1e-12)

    def test_rounding_uses_whole_steps_and_saturates(self):
        values = rounded(np.array([0.30, -9.0, 9.0]), 8, -4)
        np.testing.assert_array_equal(values, [0.3125, -8.0, 127 / 16])

    def test_chosen_step_is_no_worse_than_covering_the_extremes(self):
        x = np.r_[np.random.default_rng(1).normal(0, 0.1, 5000), 3.4]
        error = lambda e: np.mean((rounded(x, 8, e) - x) ** 2)
        self.assertLessEqual(error(best_exponent(x, 8)), error(-5))

    def test_quantized_weights_fit_in_their_bits(self):
        for weight, _ in Quantized(Bits(8, 16, level=True), {}).weights:
            step = 2.0 ** best_exponent(weight, 8)
            whole = weight / step
            np.testing.assert_array_equal(whole, np.round(whole))
            self.assertLessEqual(len(np.unique(weight)), 256)

    def test_sums_fit_in_32_bits_and_leveling_reduces_the_error(self):
        seen, exact = signals(INPUTS), forward(INPUTS, layers())
        wrong = []
        for level in (False, True):
            bits = Bits(8, 16, level=level)
            steps = exponents(bits, seen)
            net = Quantized(bits, steps)
            wrong.append(np.abs(net.act(INPUTS) - exact).mean())
            whole = net.weights[0][0] / 2.0 ** best_exponent(net.weights[0][0], 8)
            entry = rounded(INPUTS * net.scale, 16, steps["entrada"]) / 2.0 ** steps["entrada"]
            self.assertLess((np.abs(entry) @ np.abs(whole).T).max(), 2**31)
        self.assertLess(wrong[1], wrong[0])
        self.assertGreaterEqual(leveling().min(), 0.25)


if __name__ == "__main__":
    unittest.main()
