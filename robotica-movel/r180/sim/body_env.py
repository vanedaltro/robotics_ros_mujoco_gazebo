"""Ambiente dos cadernos 18 e 19. Uma rede comanda as rodas e os servos e segue um pedido de pose e altura."""

from collections import deque
from dataclasses import dataclass
from math import atan2, cos, hypot, radians, sin

import gymnasium as gym
import mujoco as mj
import numpy as np

from .legs import EFFORT, HIGH, LONG, SAFE, SHORT, Legs, Schedule, leg_xml, length_for, posture, servo, servo_for, shin_for
from .rl_env import FALL, FRAMES, LIMIT, NOISE, PUSH_TIME, TICKS, Robot, draw
from .sensor_bench import kd, kp, period, radius, step, theta_eq, wrap
from .terrain_env import SIDE_NOISE, ground_speed

TURN = 0.4 * LIMIT  # maior torque diferencial
MIDDLE, HALF = (SAFE + HIGH) / 2, (HIGH - SAFE) / 2
SLEW = servo["servo_rate_limit_rad_s"] * period
SMOOTH = 0.1  # s, suavização do pedido aos servos. Sem ela o ruído do treino sacode o corpo
MAX_SPEED, MAX_TURN = 0.25, 1.5  # m/s e rad/s
LOST = 0.40  # distância em m até a pose pedida que encerra o episódio
OFFSET = 0.15  # no treino, o pedido começa até esta distância do robô, para ele aprender a voltar
MODES = ("parado", "andar", "girar", "curva")


@dataclass(frozen=True)
class Body(Robot):
    """Robô do caderno 15 com servos imperfeitos."""

    servo_gain: float = 1.0  # fator da rigidez do servo
    trim: tuple = (0.0, 0.0)  # erro de montagem de cada servo em rad


def draw_body(rng, amount=1.0):
    robot = draw(rng, amount)
    pushes = tuple((start, force / 2) for start, force in robot.pushes)
    values = dict(robot.__dict__, pushes=pushes, tilt=robot.tilt / 2)
    return Body(**values, servo_gain=1 + amount * rng.uniform(-0.4, 0.4),
                trim=tuple(amount * radians(1.5) * rng.uniform(-1, 1, 2)))


def ramp(values, limit):
    """Limita a variação por decisão, para o pedido não ter degraus."""
    out = np.array(values, float)
    for i in range(1, len(out)):
        out[i] = out[i - 1] + np.clip(values[i] - out[i - 1], -limit, limit)
    return out


def plan(segments):
    """Transforma [(duração s, velocidade m/s, giro rad/s, comprimento da perna m)] em uma linha por decisão.

    Colunas: x, y, yaw, velocidade, giro e comprimento da perna.
    """
    dt = TICKS * period
    raw = np.concatenate([np.tile(values, (round(time / dt), 1)) for time, *values in segments])
    raw[0, :2] = 0
    speed, rate = ramp(raw[:, 0], 0.5 * dt), ramp(raw[:, 1], 4.0 * dt)
    length = ramp(raw[:, 2], 0.010 * dt)
    yaw = np.cumsum(rate) * dt
    x, y = np.cumsum(speed * np.cos(yaw)) * dt, np.cumsum(speed * np.sin(yaw)) * dt
    return np.column_stack((x, y, yaw, speed, rate, length))


def route(stops, length=0.081, speed=0.20, rate=1.2, rest=1.0):
    """Leva a pontos da sala: gira até o rumo do ponto, anda, gira até o yaw final e ajusta a altura.

    stops = [(x m, y m, yaw final rad ou None, comprimento da perna m)]. Partida em (0, 0) com yaw zero.
    """
    dt = TICKS * period
    x = y = yaw = 0.0
    rows = [np.tile([x, y, yaw, 0, 0, length], (round(rest / dt), 1))]

    def move(distance, angle, height, time):
        nonlocal x, y, yaw, length
        count = round(time / dt)
        time, phase = count * dt, np.arange(1, count + 1) / count
        done, pace = (1 - np.cos(np.pi * phase)) / 2, np.pi * np.sin(np.pi * phase) / (2 * time)
        rows.append(np.column_stack((x + distance * np.cos(yaw) * done, y + distance * np.sin(yaw) * done,
                                     yaw + angle * done, distance * pace, angle * pace,
                                     length + (height - length) * done)))
        x, y, yaw, length = rows[-1][-1][[0, 1, 2, 5]]

    def rotate(angle):
        angle = float(wrap(angle))
        if abs(angle) > 1e-6:
            move(0, angle, length, max(0.4, abs(angle) * np.pi / (2 * rate)))

    for goal_x, goal_y, goal_yaw, height in stops:
        distance = hypot(goal_x - x, goal_y - y)
        if distance > 1e-6:
            rotate(atan2(goal_y - y, goal_x - x) - yaw)
            move(distance, 0, length, max(0.5, distance * np.pi / (2 * speed)))
        if goal_yaw is not None:
            rotate(goal_yaw - yaw)
        move(0, 0, height, max(0.5, abs(height - length) * 200))
        rows.append(np.tile([x, y, yaw, 0, 0, length], (round(rest / dt), 1)))
    return np.concatenate(rows)


def draw_plan(rng, duration):
    segments, left = [], duration
    length = rng.uniform(SHORT, LONG)
    while left > 0:
        time, mode = rng.uniform(1.5, 3.0), MODES[rng.integers(len(MODES))]
        speed = rng.uniform(-MAX_SPEED, MAX_SPEED) * (mode in ("andar", "curva"))
        rate = rng.uniform(-MAX_TURN, MAX_TURN) * (mode in ("girar", "curva"))
        segments.append((time, speed, rate, length))
        if rng.random() < 0.6:
            length = rng.uniform(SHORT, LONG)
        left -= time
    return plan(segments)[: round(duration / (TICKS * period))]


class BodyEnv(gym.Env):
    """Ação: torque comum, torque diferencial, servos juntos e servos em oposição, de -1 a +1.

    As duas primeiras formam o torque de cada roda e as outras o ângulo de cada servo.
    """

    LEVEL = 0.06, radians(3)  # peso do corpo de lado e o ângulo que já custa metade dele
    FALL_COST = 50.0
    PEAK = 1.0  # maior ação de torque comum: quantas vezes LIMIT o controle pode pedir

    def __init__(self, amount=1.0, duration=8.0):
        self.amount, self.duration = amount, duration
        top = np.array([self.PEAK, 1, 1, 1], np.float32)
        self.action_space = gym.spaces.Box(-top, top)
        self.observation_space = gym.spaces.Box(-10, 10, (16 * FRAMES,), np.float32)
        self._load(leg_xml())

    def _load(self, xml):
        self.model = mj.MjModel.from_xml_string(xml)
        self.data = mj.MjData(self.model)
        self.legs = Legs(self.model)
        self.design = Legs(mj.MjModel.from_xml_string(leg_xml()))  # robô do projeto, sem o sorteio
        self.design_posture = posture(self.design, 0.0)
        self.wheel_dof = [self.model.joint(f"wheel_{side}").dofadr[0] for side in ("left", "right")]
        names = ("body_mass", "body_inertia", "body_ipos", "geom_friction", "dof_damping",
                 "actuator_gainprm", "actuator_biasprm")
        self.nominal = {name: getattr(self.model, name).copy() for name in names}

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        options = options or {}
        self.robot = options.get("robot") or draw_body(self.np_random, self.amount)
        self.plan = options.get("plan")
        if self.plan is None:
            self.plan = draw_plan(self.np_random, self.duration)
            self.plan[:, :2] += self.amount * self.np_random.uniform(-OFFSET, OFFSET, 2)
        self._build()
        self._start()
        return self._observation(), {}

    def _build(self):
        robot, model = self.robot, self.model
        for name, value in self.nominal.items():
            getattr(model, name)[:] = value
        trunk = self.legs.trunk
        model.body_mass[trunk] *= robot.mass
        model.body_inertia[trunk] *= robot.mass
        model.body_ipos[trunk] += [robot.com_x, 0, robot.com_z]
        model.geom_friction[:, 0] = robot.friction
        model.dof_damping[self.wheel_dof] *= robot.damping
        model.actuator_gainprm[2:, 0] *= robot.servo_gain
        model.actuator_biasprm[2:, 1] *= robot.servo_gain
        mj.mj_setConst(model, self.data)

    def _start(self):
        q = float(servo_for(self.plan[0, 5]))
        self.command = np.full(2, q)  # ângulo pedido a cada servo, já com o limite de velocidade
        self.legs.place(self.data, q, theta_eq + self.robot.tilt)
        self.queue = deque([np.zeros(2)] * self.robot.delay)
        self.applied = np.zeros(2)
        self.action = np.array([0, 0, (q - MIDDLE) / HALF, 0])
        self.count, self.ticks = 0, 0
        self.pose, self.speed = np.zeros(3), 0.0  # odometria
        self.angles = None
        self._sense()
        self.frames = deque([self._reading()] * FRAMES, maxlen=FRAMES)

    def target(self):
        return self.plan[min(self.count, len(self.plan) - 1)]

    def _attitude(self):
        w, x, y, z = self.data.qpos[3:7]
        rate_x, rate_y, rate_z = self.data.qvel[3:6]
        up_x, up_y, up_z = 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)
        pitch, roll = atan2(-up_x, hypot(up_y, up_z)), atan2(up_y, up_z)
        yaw = atan2(2 * (x * y + w * z), 1 - 2 * (y * y + z * z))
        pitch_rate = rate_y * cos(roll) - rate_z * sin(roll)
        yaw_rate = (rate_y * sin(roll) + rate_z * cos(roll)) / max(cos(pitch), 0.1)
        return np.array([pitch, pitch_rate, roll, rate_x, yaw, yaw_rate])

    def _sense(self):
        """Leituras com erro. O ângulo real do servo não é medido, então a odometria usa o ângulo pedido."""
        self.truth = self._attitude()
        noise = self.robot.noise * self.np_random.standard_normal(6)
        read = self.truth + np.r_[NOISE[2:], SIDE_NOISE] * noise
        read[0] += self.robot.pitch_bias
        self.read = read
        angles = read[0] + shin_for(self.command) + self.data.qpos[self.legs.wheel]
        if self.angles is None:
            self.angles, self.pose[2] = angles, read[4]
        left, right = radius * (angles - self.angles) / period
        self.angles = angles
        self.speed = ground_speed(left, right, read[5], self.speed)
        self.pose[:2] += self.speed * period * np.array([cos(read[4]), sin(read[4])])
        self.pose[2] = read[4]
        self.error = self._gap(self.pose)

    def _gap(self, pose):
        """Pose pedida vista do robô: quanto falta para a frente, para a esquerda e de rumo."""
        x, y, yaw = self.target()[:3]
        dx, dy = x - pose[0], y - pose[1]
        c, s = cos(pose[2]), sin(pose[2])
        return np.array([c * dx + s * dy, -s * dx + c * dy, float(wrap(yaw - pose[2]))])

    def true_pose(self):
        axle = self.data.xpos[self.legs.wheel_body].mean(axis=0)
        return np.array([axle[0], axle[1], self.truth[4]])

    def _reading(self):
        _, _, _, speed, rate, length = self.target()
        pitch, pitch_rate, roll, roll_rate, _, yaw_rate = self.read
        left, right = (self.command - MIDDLE) / HALF
        level = (length - (SHORT + LONG) / 2) / ((LONG - SHORT) / 2)
        return np.r_[
            (pitch - theta_eq) / radians(6), pitch_rate / 2, roll / radians(6), roll_rate / 2,
            self.speed / 0.3, yaw_rate / 2, self.error / [0.2, 0.2, radians(20)],
            speed / MAX_SPEED, rate / MAX_TURN, level, self.action[:2], (left + right) / 2, (left - right) / 2,
        ]

    def _remember(self):
        self.frames.append(self._reading())

    def _observation(self):
        return np.clip(np.concatenate(self.frames), -10, 10).astype(np.float32)

    def wheel_limit(self):
        """Maior torque em N·m que cada roda pode receber agora."""
        return LIMIT

    def _actuate(self, action):
        """O equilíbrio tem prioridade sobre o giro, como nos cadernos anteriores."""
        limit = self.wheel_limit()
        common = float(np.clip(LIMIT * action[0], -limit, limit))
        margin = limit - abs(common)
        turn = float(np.clip(TURN * action[1], -margin, margin))
        self.queue.append(np.array([common - turn, common + turn]))
        self.applied = self.queue.popleft()
        wanted = np.clip(MIDDLE + HALF * (action[2] + action[3] * np.array([1, -1])), SAFE, HIGH)
        self.command = self.command + np.clip((wanted - self.command) * period / SMOOTH, -SLEW, SLEW)
        self.data.ctrl[:2] = self.robot.motor * self.applied
        self.data.ctrl[2:] = self.command + self.robot.trim

    def _disturb(self):
        now = self.ticks * period
        force = sum(f for start, f in self.robot.pushes if start <= now < start + PUSH_TIME)
        self.data.xfrc_applied[self.legs.trunk, 0] = force * cos(self.truth[4])
        self.data.xfrc_applied[self.legs.trunk, 1] = force * sin(self.truth[4])

    def step(self, action):
        """A rede decide a 125 Hz. Uma função no lugar da ação decide a 250 Hz, como o LQR."""
        before = self.action
        for _ in range(TICKS):
            now = action(self) if callable(action) else action
            self.action = np.clip(np.asarray(now, float), self.action_space.low, self.action_space.high)
            self._disturb()
            self._actuate(self.action)
            mj.mj_step(self.model, self.data, nstep=round(period / step))
            self.ticks += 1
            self._sense()
        self.count += 1
        self._remember()
        gap = self._gap(self.true_pose())
        fell = abs(self.truth[0]) >= FALL or abs(self.truth[2]) >= FALL or hypot(*gap[:2]) >= LOST
        reward, terms = self._reward(gap, self.action - before, fell)
        return self._observation(), reward, bool(fell), self.count >= len(self.plan), terms

    def _reward(self, gap, change, fell):
        """Mesma regra dos cadernos 15 e 16: as penalidades somam menos que 1.

        Posição e altura têm uma parte que continua crescendo longe do alvo. Sem ela a rede se acomoda:
        afasta-se do ponto ou escolhe uma altura média e ignora o pedido.
        """
        far = hypot(*gap[:2])
        _, _, _, speed, rate, length = self.target()
        height = np.mean(self.legs.length(self.data)) - length
        soft = lambda error, scale: error**2 / (error**2 + scale**2)
        terms = {
            "vivo": 1.0,
            "posição": -0.15 * soft(far, 0.02) - 0.20 * min(far / LOST, 1),
            "rumo": -0.12 * soft(gap[2], radians(6)),
            "altura": -0.05 * soft(height, 0.002) - 0.10 * min(abs(height) / 0.012, 1),
            "velocidade": -0.08 * min(((self.speed - speed) / 0.3) ** 2, 1),
            "giro": -0.05 * min(((self.truth[5] - rate) / 2) ** 2, 1),
            "nível": -self.LEVEL[0] * soft(self.truth[2], self.LEVEL[1]),
            "energia": -0.03 * float(np.mean((self.applied / LIMIT) ** 2)),
            "oscilação": -0.12 * float(np.mean(np.minimum(change**2, 1))),
            "queda": -self.FALL_COST * fell,
        }
        return float(sum(terms.values())), terms


class Classic:
    """Referência: LQR programado pela altura, PD de rumo e servo no ângulo da tabela.

    Os ganhos vêm do robô do projeto. O controle não conhece a massa nem o centro de massa sorteados.
    """

    def __init__(self, env, distance=0.10, effort=EFFORT):
        self.schedule = Schedule(env.design, distance, effort)

    def __call__(self, env):
        length = env.target()[5]
        return [self.common(env) / LIMIT, self.steer(env) / TURN, (float(servo_for(length)) - MIDDLE) / HALF, 0.0]

    def state(self, env, equilibrium):
        """Posição, velocidade, pitch e taxa em relação ao pedido, na direção em que o robô aponta."""
        ahead, _, heading = env.error
        return np.array([-ahead, env.speed - env.target()[3] * cos(heading), env.read[0] - equilibrium, env.read[1]])

    def common(self, env):
        gain, equilibrium = self.schedule(float(np.mean(length_for(env.command))))
        return float(np.clip(-gain @ self.state(env, equilibrium), -env.PEAK * LIMIT, env.PEAK * LIMIT))

    def steer(self, env):
        _, _, _, speed, rate, _ = env.target()
        _, left, heading = env.error
        aim = atan2(left, 0.08) * min(1.0, abs(speed) / 0.05) * np.sign(speed)
        return kp * (heading + float(np.clip(aim, -0.35, 0.35))) + kd * (rate - env.read[5])
