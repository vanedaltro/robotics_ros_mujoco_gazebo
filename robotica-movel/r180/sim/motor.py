"""Motor DC comandado por tensão, com grandezas referidas à saída do redutor."""
from math import pi

import mujoco as mj
import numpy as np


class Motor:
    def __init__(self, ref, cfg):
        data = ref["motor"]
        no_load = data["no_load_rpm"] * 2 * pi / 60
        self.torque_per_volt = data["stall_Nm_theoretical"] / data["rated_V"]
        self.back_emf_damping = data["stall_Nm_theoretical"] / no_load
        self.reflected_inertia = cfg["rotor_inertia_kg_m2"] * data["ratio"] ** 2
        self.voltage_limit = cfg["motor_voltage_limit_V"]

    def apply(self, model):
        """Faz data.ctrl representar volts nas rodas. Chame uma única vez por modelo."""
        for side in ("left", "right"):
            dof = model.joint(f"wheel_{side}").dofadr[0]
            motor = model.actuator(f"wheel_{side}").id
            model.dof_damping[dof] += self.back_emf_damping
            model.dof_armature[dof] += self.reflected_inertia
            model.actuator_gear[motor, 0] = self.torque_per_volt
            model.actuator_ctrlrange[motor] = -self.voltage_limit, self.voltage_limit
        mj.mj_setConst(model, mj.MjData(model))

    def voltage(self, torque, wheel_rate=0.0):
        """Tensão para obter o torque. Sem wheel_rate, a contra-EMF não é compensada."""
        volts = (np.asarray(torque) + self.back_emf_damping * np.asarray(wheel_rate)) / self.torque_per_volt
        return np.clip(volts, -self.voltage_limit, self.voltage_limit)
