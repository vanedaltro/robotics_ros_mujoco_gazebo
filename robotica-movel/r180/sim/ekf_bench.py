"""Bancada de malha fechada do caderno 07 com injeção de falhas antes do piloto."""

import numpy as np
import mujoco as mj
from xml.etree import ElementTree as ET
from dataclasses import dataclass
from sim.model import build_xml, vector
from sim.controller import Balance
from sim.sensor_bench import (
    ref,
    cfg,
    tuned,
    theta_eq,
    release,
    equilibrium_deg,
    period,
    step,
    radius,
    track,
    g,
    speed_period,
    kp,
    kd,
    trajectory as trajectory,
    guidance,
    wrap,
    attitude,
)


tick = 2 * np.pi / (ref["motor"]["ratio"] * ref["motor"]["counts_per_motor_rev_x4"])
xml = ET.fromstring(build_xml(ref, cfg))
trunk = xml.find(".//body[@name='trunk']")
ET.SubElement(
    trunk,
    "site",
    name="imu",
    pos=vector(ref["imu_body_approx_rel_trunk_m"]),
    size=".002",
)
sensors = ET.SubElement(xml, "sensor")
for joint in ("wheel_left", "wheel_right"):
    ET.SubElement(sensors, "jointpos", name=joint + "_angle", joint=joint)
for sensor in ("gyro", "accelerometer"):
    ET.SubElement(sensors, sensor, name=sensor, site="imu")
model = mj.MjModel.from_xml_string(ET.tostring(xml, encoding="unicode"))
assert model.nsensordata == 8


def read(data, rng, t):
    raw = data.sensordata
    counts = np.rint(raw[:2] / tick).astype(int)
    drift = np.array([0.08, -0.12, 0.6 + 0.012 * t])
    gyro = raw[2:5] + np.radians(drift + rng.normal(0, 0.10, 3))
    accel = raw[5:8] + rng.normal(0, 0.04, 3)
    return counts, gyro, accel


def calibrate(rng):
    bench = release(model, equilibrium_deg)
    samples = []
    for k in range(201):
        mj.mj_step(model, bench, nstep=round(period / step))
        mj.mj_forward(model, bench)
        if k:
            _, gyro, acc = read(bench, rng, 0.0)
            samples.append(
                [gyro[1], gyro[2], np.arctan2(-acc[0], np.hypot(acc[1], acc[2]))]
            )
    return np.mean(samples, axis=0)


def predict(x, P, q, settings):
    X, Y, psi, v, theta, s, w, gamma, bz = x
    h = period
    C, S = np.cos(psi), np.sin(psi)
    xp = x + h * np.array([v * C, v * S, w, 0, q, v, 0, w, 0])
    F = np.eye(9)
    F[0, 2], F[0, 3] = -h * v * S, h * C
    F[1, 2], F[1, 3] = h * v * C, h * S
    F[2, 6] = F[7, 6] = F[5, 3] = h
    cov = F @ P @ F.T + settings.Q
    cov[7, 7] += (0.05 * h * w) ** 2
    cov[:2, :2] += settings.sigma_d**2 * abs(v) * h * np.eye(2)
    return xp, cov


Q = np.diag(np.square([2e-6, 2e-6, 1e-6, 0.003, 8e-6, 2e-6, 0.025, 0.000006, 0.000008]))
R = np.diag(np.square([0.00009, 0.0012, 0.002, 0.5]))


def observation(x, theta0):
    theta, w = x[4], x[6]
    expected = np.array(
        [
            x[5] - radius * (theta - theta0),
            x[7],
            w * np.cos(theta) + x[8],
            -g * np.sin(theta),
        ]
    )
    H = np.zeros((4, 9))
    H[0, 5], H[0, 4], H[1, 7] = 1.0, -radius, 1.0
    H[2, 4], H[2, 6], H[2, 8] = -w * np.sin(theta), np.cos(theta), 1.0
    H[3, 4] = -g * np.cos(theta)
    return expected, H


@dataclass
class Settings:
    Q: np.ndarray
    R: np.ndarray
    sigma_d: float = 0.002


original = Settings(Q, R)


class Pilot:
    def __init__(self, calibration, settings, correct, gate):
        self.settings, self.correct, self.gate = settings, correct, gate
        self.stats = np.zeros(9)
        self.by, bz, self.theta0 = calibration
        self.x = np.array([0.0, 0.0, 0.0, 0.0, self.theta0, 0.0, 0.0, 0.0, bz])
        self.P = np.diag(
            np.square([0, 0, 0, 0.002, 0.0004, 0.00001, 0.003, 0.00001, 0.0002])
        )
        self.ctrl = Balance(tuned, theta_eq, "PI")
        self.offset = 0.0
        self.last_q = 0.0

    def act(self, i, row, sample):
        counts, gyro, acc = sample
        q = gyro[1] - self.by
        if i == 0:
            self.start = counts.copy()
        else:
            self.x, self.P = predict(
                self.x, self.P, (self.last_q + q) / 2, self.settings
            )
            left, right = radius * tick * (counts - self.start)
            z = np.array([(left + right) / 2, (right - left) / track, gyro[2], acc[0]])
            self.x, self.P, self.stats = self.correct(
                self.x, self.P, z, self.theta0, self.settings.R, self.gate
            )
        self.last_q = q
        X, Y, psi, v, theta, s, w, gamma, bz = self.x
        if i % round(speed_period / period) == 0:
            speed, self.offset = guidance(row, X, Y, psi, 4.0, 0.04)
            self.ctrl.update_speed(theta, v, speed)
        self.ctrl.update_pitch(theta, q)
        delta = kp * wrap(row[3] + self.offset - psi) + kd * (row[5] - w)
        return self.ctrl.allocate(delta)


def run(route, settings, correct, seed, inject=None, gate=False):
    rng = np.random.default_rng(seed)
    pilot = Pilot(calibrate(rng), settings, correct, gate)
    data = release(model, equilibrium_deg)
    history = {
        k: [] for k in ["truth", "est", "poses", "xy_cov", "stats", "raw", "measured"]
    }
    for i, row in enumerate(route):
        sample = read(data, rng, row[0])
        if inject is not None:
            sample = inject(row[0], sample)
        data.ctrl[:] = pilot.act(i, row, sample)
        pitch, roll, yaw, rate = attitude(data)
        X, Y = (
            data.body("wheel_left").xpos[:2] + data.body("wheel_right").xpos[:2]
        ) / 2
        history["truth"].append([X, Y, yaw, pitch, roll, *data.ctrl, rate])
        history["poses"].append(data.qpos.copy())
        history["est"].append(pilot.x.copy())
        history["xy_cov"].append(pilot.P[:2, :2].copy())
        history["stats"].append(pilot.stats.copy())
        history["raw"].append(data.sensordata.copy())
        history["measured"].append(np.concatenate(sample))
        if max(abs(pitch), abs(roll)) >= np.radians(cfg["fall_angle_deg"]):
            data.ctrl[:] = 0.0
            break
        mj.mj_step(model, data, nstep=round(period / step))
        mj.mj_forward(model, data)
    return dict(route=route[: i + 1], **{k: np.asarray(v) for k, v in history.items()})
