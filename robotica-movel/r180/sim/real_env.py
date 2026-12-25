"""O robô com os defeitos que o treino dos cadernos 18 a 27 não tinha: atrito seco, bateria, atraso e motores desiguais.

O controle continua pedindo torque. O firmware transforma o pedido em tensão, compensa a rotação pelo encoder e parte
do atrito, e corrige pela tensão da bateria, que ele mede com erro. As faixas são hipóteses: nada foi medido no robô.
"""

from dataclasses import dataclass, replace

import numpy as np

from .body_env import LIMIT
from .drive import MOTOR, SOFT
from .imu_env import ImuEnv, ImuTerrainEnv, StudentEnv, StudentTerrainEnv
from .imu_gaps import COUNT
from .sensor_bench import period

STALL = MOTOR.torque_per_volt * MOTOR.voltage_limit  # N·m com a tensão máxima e a roda parada
FRICTION = 0.004  # N·m por roda, o maior atrito seco sorteado
METER = 0.06  # erro da medida da bateria: o conversor do ESP32 sem calibração
STEADY = 0.25 * STALL  # N·m que o motor aguenta sem parar: o fabricante aconselha até 25% da corrente travado
PEAK = 0.035  # N·m em picos curtos
HEATING = 4.0  # s, tempo suposto para o enrolamento esquentar
SAG = 0.10  # parte da tensão que a bateria perde com os dois motores na força máxima


# Com o padrão do MuJoCo, a roda gira devagar mesmo com torque menor que o atrito. Assim ela fica parada
STIFF = (0.004, 1), (0.99, 0.999)


@dataclass(frozen=True)
class Defects:
    """O padrão é o robô sem defeito."""

    friction: float = 0.0  # atrito seco por roda em N·m
    known: float = 0.0  # atrito seco que o firmware compensa
    battery: float = 1.0  # tensão da bateria dividida pela que o firmware usa na conta
    sag: float = 0.0  # parte da tensão perdida na força máxima
    uneven: float = 0.0  # quanto a roda esquerda é mais forte e a direita mais fraca
    delay: int = 0  # atraso em períodos de 4 ms, além do sorteado em draw


TYPICAL = Defects(friction=0.002, known=0.0015, battery=0.97, sag=0.05, uneven=0.04, delay=2)  # para pilotar


def draw_defects(robot):
    """Sai do próprio robô: a mesma cena traz sempre os mesmos defeitos, para qualquer controle."""
    amount = robot.noise
    rng = np.random.default_rng(np.frombuffer(np.array([robot.mass, robot.com_x, robot.com_z]).tobytes(), np.uint32))
    friction = amount * rng.uniform(0, FRICTION)
    return Defects(friction, friction * rng.uniform(0.4, 1.1), 1 + amount * METER * rng.uniform(-1, 1),
                   amount * rng.uniform(0, SAG), amount * rng.uniform(-0.10, 0.10), round(amount * rng.integers(0, 3)))


class Real:
    """Vai na frente de um ambiente. data.ctrl das rodas continua em N·m: é o torque da tensão com a roda parada."""

    PEAK = PEAK / LIMIT

    def reset(self, *, seed=None, options=None):
        self.asked_defects = (options or {}).get("defects")
        return super().reset(seed=seed, options=options)

    def _build(self):
        self.defects = d = self.asked_defects or draw_defects(self.robot)
        self.winding = self.robot.motor  # mais resistência reduz a força e o freio juntos
        # O professor lê o robô: precisa saber a força e o atraso de verdade
        self.robot = replace(self.robot, motor=self.winding * d.battery, delay=self.robot.delay + d.delay)
        super()._build()
        self.model.dof_damping[self.wheel_dof] += self.winding * MOTOR.back_emf_damping
        self.model.dof_frictionloss[self.wheel_dof] = d.friction
        self.model.dof_solref[self.wheel_dof], self.model.dof_solimp[self.wheel_dof, :2] = STIFF
        self.model.actuator_ctrlrange[:2] = -1.1 * STALL, 1.1 * STALL

    def _start(self):
        self.steps, self.rate, self.heat = None, np.zeros(2), 0.0
        super()._start()

    def _sense(self):
        """O encoder só conta passos inteiros. A posição verdadeira volta logo depois da leitura."""
        wheels = self.data.qpos[self.legs.wheel].copy()
        steps = np.floor(wheels / COUNT)
        self.rate = np.zeros(2) if self.steps is None else (steps - self.steps) * COUNT / period
        self.steps = steps
        self.data.qpos[self.legs.wheel] = steps * COUNT
        super()._sense()
        self.data.qpos[self.legs.wheel] = wheels

    def wheel_limit(self):
        """O pico inteiro com o motor frio. Perto do limite de calor, desce aos poucos até o torque contínuo."""
        return STEADY + (PEAK - STEADY) * float(np.clip((1 - self.heat) / 0.2, 0, 1))

    def _actuate(self, action):
        super()._actuate(action)
        # O calor cresce com o quadrado da corrente, que acompanha o torque. Vale a roda mais exigida
        self.heat += (np.max(self.applied**2) / STEADY**2 - self.heat) * period / HEATING
        d = self.defects
        asked = self.applied + d.known * np.tanh(self.applied / SOFT)
        effort = asked + MOTOR.back_emf_damping * self.rate  # a compensação usa a leitura mais nova
        load = float(np.mean(np.minimum(np.abs(asked) / STALL, 1)))  # a corrente acompanha o torque
        volts = d.battery * (1 - d.sag * load)
        self.data.ctrl[:2] = self.winding * volts * np.clip(effort, -STALL, STALL) * (1 + d.uneven * np.array([1, -1]))


class RealEnv(Real, StudentEnv):
    pass


class RealTerrainEnv(Real, StudentTerrainEnv):
    pass


class RealImuEnv(Real, ImuEnv):
    pass


class RealImuTerrainEnv(Real, ImuTerrainEnv):
    pass


def real_world(name, terrain=False):
    """Como body_bench.world, para os controles que usam a IMU."""
    if name.startswith("imu "):
        return RealImuTerrainEnv() if terrain else RealImuEnv()
    return RealTerrainEnv() if terrain else RealEnv()
