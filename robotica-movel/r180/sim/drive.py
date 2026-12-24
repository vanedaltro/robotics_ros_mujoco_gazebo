"""Motor comandado por tensão, como na ponte H, com a compensação que o firmware consegue fazer pelo encoder.

python -m sim.drive     # grava politicas/motor_tensao.json

Os controles pedem torque. A ponte H aplica tensão, e o motor que gira perde torque: torque = k·V - b·velocidade.
O firmware soma b·velocidade ao pedido. A velocidade vem do encoder, que só conta passos inteiros.
Constantes de catálogo e atritos supostos: nada aqui foi medido no robô.
"""

import json
from collections import deque
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass

import numpy as np

from .body_bench import controller, world
from .imu_exam import LQR
from .imu_gaps import COUNT, FIRST, NETWORK, PART, ROBOTS, SCENES, report, trial
from .motor import Motor
from .rl_train import FOLDER
from .sensor_bench import cfg, period, ref

MOTOR = Motor(ref, cfg)
SOFT = 0.001  # N·m, onde a compensação do atrito seco muda de sinal aos poucos


@dataclass(frozen=True)
class Drive:
    encoder: bool = True  # False: velocidade verdadeira, só para comparar
    smooth: float = 0.0  # s, filtro da velocidade medida
    friction: float = 0.0  # atrito seco por roda em N·m
    known: float = 0.0  # atrito seco que o firmware soma ao pedido
    late: bool = False  # a compensação sofre o mesmo atraso do comando
    battery: bool = False  # por que o motor sorteado é fraco: bateria (True) ou resistência do motor (False)


class VoltageDrive:
    """Vai na frente de um ambiente. data.ctrl das rodas continua em N·m: é o torque que a tensão produz parada."""

    drive = Drive()

    def _build(self):
        super()._build()
        # Mais resistência reduz a força e o freio juntos. Bateria fraca reduz só a força, e a conta deixa de fechar
        brake = 1.0 if self.drive.battery else self.robot.motor
        self.model.dof_damping[self.wheel_dof] += brake * MOTOR.back_emf_damping
        self.model.dof_frictionloss[self.wheel_dof] = self.drive.friction
        stall = MOTOR.torque_per_volt * MOTOR.voltage_limit
        self.model.actuator_ctrlrange[:2] = -stall, stall

    def _start(self):
        super()._start()
        self.steps, self.rate = self._encoder(), np.zeros(2)
        self.rates = deque([np.zeros(2)] * self.robot.delay * self.drive.late)

    def _encoder(self):
        return np.floor(self.data.qpos[self.legs.wheel] / COUNT)

    def _wheel_rate(self):
        """Velocidade das rodas em rad/s que o firmware usa."""
        if self.drive.encoder:
            steps = self._encoder()
            rate, self.steps = (steps - self.steps) * COUNT / period, steps
            self.rate = self.rate + (rate - self.rate) * period / (period + self.drive.smooth)
        else:
            self.rate = self.data.qvel[self.wheel_dof].copy()
        self.rates.append(self.rate)
        return self.rates.popleft()

    def _actuate(self, action):
        super()._actuate(action)
        asked = self.applied + self.drive.known * np.tanh(self.applied / SOFT)
        volts = MOTOR.voltage(asked, self._wheel_rate())
        self.data.ctrl[:2] = self.robot.motor * MOTOR.torque_per_volt * volts


CASES = {
    "compensação ideal": Drive(encoder=False),
    "velocidade pelo encoder": Drive(),
    "encoder com filtro de 10 ms": Drive(smooth=0.010),
    "compensação atrasada junto com o comando": Drive(late=True),
    "bateria fraca, sem o firmware saber": Drive(battery=True),
    "atrito seco de 2 mN·m por roda": Drive(friction=0.002),
    "o mesmo atrito, compensado": Drive(friction=0.002, known=0.002),
}


def driven(env, drive):
    """O mesmo ambiente com o motor por tensão."""
    kind = type(env)
    return type(f"Voltage{kind.__name__}", (VoltageDrive, kind), {"drive": drive})()


def run(job):
    name, scene, case, first = job
    env, make = driven(world(name, scene != "plano"), CASES[case]), controller(name)
    return [trial(env, make, scene, seed) for seed in range(first, first + PART)]


def main():
    jobs = [(name, scene, case, FIRST + i) for case in CASES for scene in SCENES for name in (LQR, NETWORK)
            for i in range(0, ROBOTS, PART)]
    # Os mesmos robôs de sim.imu_gaps: o torque perfeito já foi rodado lá
    results = {"como no treino": json.loads((FOLDER / "lacunas.json").read_text())["como no treino"]}
    with ProcessPoolExecutor(5) as pool:
        for (name, scene, case, _), part in zip(jobs, pool.map(run, jobs)):
            results.setdefault(case, {}).setdefault(scene, {}).setdefault(name, []).extend(part)
    (FOLDER / "motor_tensao.json").write_text(json.dumps(results))
    report(results)


if __name__ == "__main__":
    main()
