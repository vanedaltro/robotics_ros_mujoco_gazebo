"""Regressões do equilíbrio em 3D. Rode com python -m unittest discover tests."""
import json
import sys
import unittest
from pathlib import Path

import mujoco as mj
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from sim.controller import Balance
from sim.kinematics import axle_position, forward_speed, pitch
from sim.model import boxes, build_xml, read_config, suspended_inertia
from sim.motor import Motor

REF = read_config(ROOT / "r180.json")
# Ganhos calculados nos cadernos 02 e 03.
CFG = dict(read_config(ROOT / "etapa_a.json"), pitch_kp_Nm_rad=.161032, pitch_kd_Nm_s_rad=.005991,
           speed_kp_rad_s_m=.203737, speed_ki_rad_m=.113187)
RADIUS = REF["wheel_radius_m"]
HEIGHT = REF["neutral_origins_world_m"]["trunk"][2] - RADIUS
CENTER = suspended_inertia(list(boxes(REF, CFG)))[1]
EQUILIBRIUM = np.arctan2(-CENTER[0], CENTER[2] + HEIGHT)


def release(model, angle, yaw=0.0):
    data = mj.MjData(model)
    turn, lean = [np.cos(yaw/2), 0, 0, np.sin(yaw/2)], [np.cos(angle/2), 0, np.sin(angle/2), 0]
    mj.mju_mulQuat(data.qpos[3:7], np.array(turn), np.array(lean))
    offset = HEIGHT * np.sin(angle)
    data.qpos[:3] = offset*np.cos(yaw), offset*np.sin(yaw), RADIUS + HEIGHT*np.cos(angle)
    mj.mj_forward(model, data)
    return data


def balance(model, data, duration, command):
    """Cascata dos cadernos. Retorna o maior erro de pitch do último segundo, ou None se cair."""
    control = Balance(CFG, EQUILIBRIUM, "PI")
    previous, errors = pitch(data), []
    for k in range(round(duration / model.opt.timestep)):
        angle = pitch(data)
        if abs(angle) >= np.radians(CFG["fall_angle_deg"]):
            return None
        if k % 20 == 0:
            rolled = angle + data.qpos[7:9].mean()
            control.update_speed(angle, RADIUS*(rolled-previous)/CFG["speed_period_s"], 0.0)
            previous = rolled
        if k % 4 == 0:
            control.update_pitch(angle, data.qvel[4])
            data.ctrl[:] = command(control.torque, data.qvel[6:8])
        errors.append(abs(angle - EQUILIBRIUM))
        mj.mj_step(model, data)
        mj.mj_forward(model, data)
    return max(errors[-1000:])


class Heading(unittest.TestCase):
    def setUp(self):
        self.model = mj.MjModel.from_xml_string(build_xml(REF, CFG))

    def test_pitch_and_speed_do_not_depend_on_yaw(self):
        for degrees in (0, 45, 90, 180, -120):
            for angle in np.radians([-5, 5]):
                yaw = np.radians(degrees)
                data = release(self.model, angle, yaw)
                self.assertAlmostEqual(pitch(data), angle, places=9)
                np.testing.assert_allclose(axle_position(data), [0, 0, RADIUS], atol=1e-9)
                data.qvel[:2] = .1*np.cos(yaw), .1*np.sin(yaw)
                self.assertAlmostEqual(forward_speed(data, HEIGHT), .1, places=9)

    def test_forward_speed_removes_trunk_rotation(self):
        # Girar em torno do eixo move o quadril, mas não avança o robô.
        for yaw in (0, np.pi/2, np.pi):
            angle, rate = np.radians(5), 2.
            data = release(self.model, angle, yaw)
            data.qvel[4] = rate
            hip = HEIGHT*np.cos(angle)*rate
            data.qvel[:3] = hip*np.cos(yaw), hip*np.sin(yaw), -HEIGHT*np.sin(angle)*rate
            self.assertAlmostEqual(forward_speed(data, HEIGHT), 0, places=9)

    def test_recovers_facing_any_direction(self):
        for degrees in (0, 90, 180):
            with self.subTest(yaw=degrees):
                data = release(self.model, np.radians(3), np.radians(degrees))
                error = balance(self.model, data, 4, lambda torque, rate: torque)
                self.assertIsNotNone(error, "queda")
                self.assertLess(np.degrees(error), .1)

    def test_notebooks_do_not_use_world_x_pitch(self):
        for path in ROOT.glob("[0-9][0-9]-*.ipynb"):
            code = "".join("".join(cell["source"]) for cell in json.loads(path.read_text())["cells"]
                           if cell["cell_type"] == "code").replace(" ", "")
            self.assertFalse("arctan2(rot[0,2],rot[2,2])" in code, path.name)


class VoltageDrive(unittest.TestCase):
    def setUp(self):
        self.motor = Motor(REF, CFG)
        self.model = mj.MjModel.from_xml_string(build_xml(REF, CFG))
        self.motor.apply(self.model)

    def test_free_wheel_reaches_no_load_speed(self):
        self.model.opt.gravity[:] = 0
        data = mj.MjData(self.model)
        data.qpos[2] = 1
        data.ctrl[:] = REF["motor"]["rated_V"]
        for _ in range(1000):
            mj.mj_step(self.model, data)
        expected = REF["motor"]["no_load_rpm"]*2*np.pi/60
        np.testing.assert_allclose(data.qvel[6:8], expected, rtol=.01)

    def test_stall_torque_and_limit(self):
        self.assertAlmostEqual(self.motor.voltage(REF["motor"]["stall_Nm_theoretical"]), 6)
        self.assertEqual(self.motor.voltage(1.0), self.motor.voltage_limit)

    def test_back_emf_must_be_compensated(self):
        start = np.radians(-3)
        plain = balance(self.model, release(self.model, start), 10,
                        lambda torque, rate: self.motor.voltage(torque))
        fixed = balance(self.model, release(self.model, start), 10, self.motor.voltage)
        self.assertIsNone(plain, "sem compensação deveria cair")
        self.assertIsNotNone(fixed, "queda com compensação")
        self.assertLess(np.degrees(fixed), .1)


if __name__ == "__main__":
    unittest.main()
