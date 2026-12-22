"""Malhas de pitch e velocidade, independentes do motor de física."""
from math import exp, radians


def clamp(value, limit):
    return max(-limit, min(limit, value))


class Balance:
    def __init__(self, cfg, equilibrium, mode):
        self.cfg = cfg
        self.mode = mode
        self.equilibrium = equilibrium
        self.reference = equilibrium
        self.integral = self.rate = self.torque = 0.0

    def update_speed(self, pitch, speed, target):
        cfg = self.cfg
        error = target - speed
        limit = radians(cfg["pitch_offset_limit_deg"])
        candidate = self.integral + cfg["speed_ki_rad_m"] * error * cfg["speed_period_s"]
        proportional = cfg["speed_kp_rad_s_m"] * error
        offset = proportional + candidate
        requested = cfg["pitch_kp_Nm_rad"] * (pitch - self.equilibrium - offset)
        requested += cfg["pitch_kd_Nm_s_rad"] * self.rate
        angle_blocked = offset * error > limit * abs(error)
        torque_blocked = requested * error < -cfg["wheel_torque_limit_Nm"] * abs(error)
        if not (angle_blocked or torque_blocked):
            self.integral = candidate
        self.reference = self.equilibrium + clamp(proportional + self.integral, limit)

    def update_pitch(self, pitch, gyro):
        cfg = self.cfg
        alpha = -expm1_ratio(cfg["pitch_period_s"], cfg["gyro_filter_s"])
        self.rate += alpha * (gyro - self.rate)
        effort = cfg["pitch_kp_Nm_rad"] * (pitch - self.reference) + cfg["pitch_kd_Nm_s_rad"] * self.rate
        self.torque = clamp(effort, cfg["wheel_torque_limit_Nm"])

    def allocate(self, differential):
        margin = self.cfg["wheel_torque_limit_Nm"] - abs(self.torque)
        delta = clamp(differential, margin)
        return self.torque - delta, self.torque + delta

    def reset(self):
        self.__init__(self.cfg, self.equilibrium, self.mode)


def expm1_ratio(period, time_constant):
    return exp(-period / time_constant) - 1 if time_constant else -1
