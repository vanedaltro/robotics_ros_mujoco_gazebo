"""Contratos do modelo articulado do caderno 17."""

import sys
import unittest
from pathlib import Path

import mujoco as mj
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sim.leg_bench import fixed, flexion, trial
from sim.legs import HIGH, SAFE, Legs, leg_xml, linkage, length_for, posture, servo_for
from sim.mpc import A, B
from sim.sensor_bench import ref, theta_eq


class LegModel(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = mj.MjModel.from_xml_string(leg_xml())
        cls.legs = Legs(cls.model)

    def test_linkage_matches_cad_poses(self):
        for pose in ref["poses"].values():
            shin, guide, wheel = linkage(pose["hip_rad"])
            np.testing.assert_allclose(wheel, pose["E_xz_m"], atol=1e-6)
            np.testing.assert_allclose([shin, guide], [pose["shin_absolute_rad"], pose["guide_rad"]], atol=1e-6)

    def test_simulated_wheel_matches_cad_poses(self):
        data = mj.MjData(self.model)
        for pose in ref["poses"].values():
            self.legs.place(data, pose["hip_rad"], 0.0)
            self.assertLess(max(self.legs.gap(data)), 1e-9)
            for body in self.legs.wheel_body:
                offset = data.xpos[body] - data.xpos[self.legs.trunk]
                np.testing.assert_allclose(offset[[0, 2]], pose["E_xz_m"], atol=1e-6)

    def test_mass_and_actuators(self):
        self.assertAlmostEqual(self.model.body_mass.sum(), ref["mass_estimates_kg"]["total"])
        self.assertEqual(self.model.nu, 4)

    def test_neutral_posture_matches_rigid_model(self):
        neutral = posture(self.legs, 0.0)
        self.assertAlmostEqual(neutral.equilibrium, theta_eq, places=9)
        np.testing.assert_allclose(neutral.B, B, atol=1e-6)
        np.testing.assert_allclose(neutral.A[:, 2], np.array(A)[:, 2], atol=1e-6)

    def test_length_table_inverts(self):
        for q in np.linspace(SAFE, HIGH, 9):
            self.assertAlmostEqual(float(servo_for(length_for(q))), q, places=4)

    def test_falls_without_control(self):
        self.assertTrue(trial(fixed(0.0), 3, tilt=np.radians(3), control=False)["fell"])

    def test_recovers_in_both_directions(self):
        for tilt in (-3, 3):
            run = trial(fixed(0.0), 4, tilt=np.radians(tilt))
            self.assertFalse(run["fell"])
            self.assertLess(np.degrees(abs(run["lean"][run["t"] > 2])).max(), 1.0)

    def test_three_flexions_without_falling(self):
        run = trial(flexion(), 19)
        self.assertFalse(run["fell"])
        self.assertLess(run["gap"].max(), 5e-4)
        self.assertEqual(run["contacts"].min(), 4)

    def test_soft_gain_avoids_leg_vibration(self):
        """O LQR do caderno 10 excita a flexão da perna em cerca de 35 Hz."""
        steady = lambda run: 1000 * run["torque"][-500:].std()
        self.assertGreater(steady(trial(fixed(0.0), 4, tilt=0.05, effort=0.0125)), 1.0)
        self.assertLess(steady(trial(fixed(0.0), 4, tilt=0.05)), 0.2)


if __name__ == "__main__":
    unittest.main()
