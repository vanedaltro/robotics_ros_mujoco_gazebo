"""Pernas articuladas da etapa B: geometria das quatro barras, modelo do MuJoCo e LQR por altura."""

from dataclasses import dataclass
from math import atan2
from xml.etree import ElementTree as ET

import mujoco as mj
import numpy as np
from scipy.linalg import expm, solve_discrete_are

from .model import SIDES, ROOT, add_wheel, boxes, build_xml, read_config, suspended_inertia, vector
from .sensor_bench import cfg, period, radius, ref, wheels

servo = read_config(ROOT / "etapa_b.json")
A, B, C, D, E = (np.array(ref["pivot_xz_rel_A_m"][name], float) for name in "ABCDE")
LOW, HIGH = servo["servo_range_rad"]  # estendida e comprimida
SAFE = np.radians(-12.0)  # antes da pose estendida, onde a altura deixa de responder ao servo
EFFORT = 0.006  # torque em N·m que o LQR aceita gastar. Com 0,0125, do caderno 10, a perna vibra
LINKS = ("arm", "shin", "guide")


def turn(angle, point):
    """Gira um ponto XZ em torno de +Y."""
    c, s = np.cos(angle), np.sin(angle)
    return np.array([point[0] * c + point[1] * s, -point[0] * s + point[1] * c])


def angle_between(before, after):
    return atan2(before[1] * after[0] - before[0] * after[1], before @ after)


def linkage(q):
    """Ângulos absolutos da canela e da biela e a posição da roda, para o servo em q."""
    b = turn(q, B)
    bc, cd, gap = np.linalg.norm(C - B), np.linalg.norm(C - D), D - b
    distance = np.linalg.norm(gap)
    along = (bc**2 - cd**2 + distance**2) / (2 * distance)
    across = np.sqrt(bc**2 - along**2)
    unit = gap / distance
    c = b + along * unit + across * np.array([-unit[1], unit[0]]) * BRANCH
    shin = angle_between(C - B, c - b)
    return shin, angle_between(C - D, c - D), b + turn(shin, E - B)


def _branch():
    """Lado da montagem que passa pela pose neutra."""
    gap, arm = D - B, C - B
    return float(np.sign(gap[0] * arm[1] - gap[1] * arm[0]))


BRANCH = _branch()
TABLE_Q = np.linspace(LOW, HIGH, 201)
_table = [linkage(q) for q in TABLE_Q]
TABLE_SHIN = np.array([row[0] for row in _table])
TABLE_X = np.array([row[2][0] for row in _table])
TABLE_LENGTH = np.array([-row[2][1] for row in _table])  # distância vertical do quadril à roda
SHORT, LONG = TABLE_LENGTH[-1], float(np.interp(SAFE, TABLE_Q, TABLE_LENGTH))


def servo_for(length):
    """Ângulo do servo para um comprimento de perna em m, dentro do curso útil."""
    length = np.clip(length, SHORT, LONG)
    return np.interp(length, TABLE_LENGTH[::-1], TABLE_Q[::-1])


def length_for(q):
    return np.interp(q, TABLE_Q, TABLE_LENGTH)


def shin_for(q):
    return np.interp(q, TABLE_Q, TABLE_SHIN)


def leg_xml(cad=False):
    """Troca as pernas soldadas por braço, canela e biela. O laço fecha em C, sem travar a rotação."""
    root = ET.fromstring(build_xml(ref, cfg, cad))
    root.set("model", "R180 V7 - Etapa B")
    trunk = root.find(".//body[@name='trunk']")
    actuators = root.find("actuator")
    actuators.clear()
    for wheel in trunk.findall("body"):
        trunk.remove(wheel)
    parts = {name: (mass, np.array(center), np.array(size)) for name, mass, center, size in boxes(ref, cfg)}
    set_inertial(trunk, [parts["trunk"], parts["head"]], np.zeros(3))
    equality = ET.SubElement(root, "equality")
    for side in SIDES:
        add_leg(trunk, side, parts, cad)
        shin = trunk.find(f".//body[@name='shin_{side}']")
        add_wheel(shin, ET.Element("asset"), actuators, ref, cfg, side, cad)
        origins = ref["neutral_origins_world_m"]
        shin.find("body").set("pos", vector(np.subtract(origins[f"wheel_{side}"], origins[f"shin_{side}"])))
        ET.SubElement(equality, "connect", name=f"loop_{side}", site1=f"loop_shin_{side}",
                      site2=f"loop_guide_{side}", solref=vector(servo["closure_solref"]))
    for side in SIDES:
        stall = servo["servo_stall_Nm"]
        ET.SubElement(actuators, "position", name=f"hip_{side}", joint=f"hip_{side}",
                      kp=str(servo["servo_kp_Nm_rad"]), forcerange=vector([-stall, stall]),
                      ctrllimited="true", ctrlrange=vector([LOW, HIGH]))
    ET.indent(root)
    return ET.tostring(root, encoding="unicode")


def set_inertial(body, parts, origin):
    mass, center, inertia = suspended_inertia([("", m, c - origin, s) for m, c, s in parts])
    old = body.find("inertial")
    if old is not None:
        body.remove(old)
    inertial = ET.Element("inertial", pos=vector(center), mass=str(mass), fullinertia=vector(
        [*inertia.diagonal(), inertia[0, 1], inertia[0, 2], inertia[1, 2]]))
    body.insert(0, inertial)


def add_leg(trunk, side, parts, cad):
    origins = {name: np.array(value) for name, value in ref["neutral_origins_world_m"].items()}
    bodies = {"trunk": trunk}
    parents = {"arm": "trunk", "shin": "arm", "guide": "trunk"}
    joints = {"arm": f"hip_{side}", "shin": f"knee_{side}", "guide": f"guide_{side}"}
    for link in LINKS:
        name, parent = f"{link}_{side}", parents[link]
        above = "trunk" if parent == "trunk" else f"{parent}_{side}"
        body = ET.SubElement(bodies[parent], "body", name=name, pos=vector(origins[name] - origins[above]))
        bodies[link] = body
        hip = link == "arm"
        damping = servo["servo_stall_Nm"] / servo["servo_no_load_rad_s"] if hip else servo["joint_damping_Nm_s_rad"]
        ET.SubElement(body, "joint", name=joints[link], type="hinge", axis="0 1 0", damping=str(damping),
                      armature=str(servo["servo_armature_kg_m2"] if hip else 0),
                      frictionloss=str(servo["servo_friction_Nm"] if hip else 0))
        set_inertial(body, [parts[name]], origins[name] - origins["trunk"])
        offset = origins[name] - origins["trunk"]
        for geom in [g for g in trunk.findall("geom") if name in (g.get("name", "")[6:], g.get("mesh"))]:
            trunk.remove(geom)
            geom.set("pos", vector(np.array(geom.get("pos").split(), float) - offset))
            body.append(geom)
    for link, pivot in (("shin", B), ("guide", D)):
        lateral = 0.0 if link == "shin" else origins[f"shin_{side}"][1] - origins[f"guide_{side}"][1]
        point = C - pivot
        ET.SubElement(bodies[link], "site", name=f"loop_{link}_{side}", pos=vector([point[0], lateral, point[1]]),
                      size=".0015", rgba="0 0 0 0")


class Legs:
    """Índices do modelo articulado e as leituras que os cadernos usam."""

    def __init__(self, model):
        self.model = model
        address = lambda name: model.joint(name).qposadr[0]
        self.hip = [address(f"hip_{side}") for side in SIDES]
        self.knee = [address(f"knee_{side}") for side in SIDES]
        self.guide = [address(f"guide_{side}") for side in SIDES]
        self.wheel = [address(f"wheel_{side}") for side in SIDES]
        self.trunk = model.body("trunk").id
        self.wheel_body = [model.body(f"wheel_{side}").id for side in SIDES]

    def place(self, data, q, pitch):
        """Fecha o laço com o servo em q (um valor ou um por lado) e apoia as rodas no piso z = 0."""
        mj.mj_resetData(self.model, data)
        q = np.broadcast_to(q, 2)
        for i, angle in enumerate(q):
            shin, guide, _ = linkage(angle)
            data.qpos[self.hip[i]], data.qpos[self.knee[i]], data.qpos[self.guide[i]] = angle, shin - angle, guide
        axle = turn(pitch, linkage(q.mean())[2])
        data.qpos[:3] = -axle[0], 0, radius - axle[1]
        data.qpos[3:7] = np.cos(pitch / 2), 0, np.sin(pitch / 2), 0
        data.ctrl[2:] = q
        mj.mj_forward(self.model, data)

    def gap(self, data):
        """Abertura do laço em C, em m, por lado."""
        point = lambda name: data.site(name).xpos
        return [np.linalg.norm(point(f"loop_shin_{side}") - point(f"loop_guide_{side}")) for side in SIDES]

    def length(self, data):
        """Distância do quadril à roda na direção vertical do corpo, em m."""
        rotation = data.xmat[self.trunk].reshape(3, 3)
        return [-(rotation.T @ (data.xpos[i] - data.xpos[self.trunk]))[2] for i in self.wheel_body]


@dataclass(frozen=True)
class Posture:
    """Robô com as pernas paradas em um ângulo do servo."""

    q: float
    equilibrium: float  # pitch em que o centro de massa fica sobre o eixo
    com: float  # distância do centro de massa suspenso ao eixo
    A: np.ndarray
    B: np.ndarray

    def gain(self, distance=0.10, effort=EFFORT):
        block = np.zeros((5, 5))
        block[:4, :4], block[:4, 4] = self.A, self.B
        exact = expm(period * block)
        Ad, Bd = exact[:4, :4], exact[:4, 4:]
        Q = np.diag(1 / np.square([distance, 0.20, np.radians(3), 1.0]))
        R = np.array([[1 / effort**2]])
        P = solve_discrete_are(Ad, Bd, Q, R)
        return np.linalg.solve(R + Bd.T @ P @ Bd, Bd.T @ P @ Ad)[0]


def posture(legs, q):
    """Soma as peças suspensas na pose q e lineariza, como nos cadernos 02 e 10."""
    model, data = legs.model, mj.MjData(legs.model)
    legs.place(data, q, 0.0)
    ids = [i for i in range(1, model.nbody) if i not in legs.wheel_body]
    masses = model.body_mass[ids]
    mass = masses.sum()
    center = masses @ data.xipos[ids] / mass
    pitch_inertia = 0.0
    for i, m in zip(ids, masses):
        axes = data.ximat[i].reshape(3, 3)
        pitch_inertia += (axes @ np.diag(model.body_inertia[i]) @ axes.T)[1, 1]
        pitch_inertia += m * np.sum((data.xipos[i] - center)[[0, 2]] ** 2)
    arm = (center - data.xpos[legs.wheel_body[0]])[[0, 2]]
    length, g = np.linalg.norm(arm), cfg["gravity_m_s2"]
    rolling = mass + wheels * 1.5  # massa mais a inércia das duas rodas dividida por r²
    M = np.array([[rolling, mass * length], [mass * length, pitch_inertia + mass * length**2]])
    fall, push = np.linalg.solve(M, [0, mass * g * length]), np.linalg.solve(M, [2 / radius, -2])
    A_, B_ = np.zeros((4, 4)), np.zeros(4)
    A_[0, 1] = A_[2, 3] = 1
    A_[1, 2], A_[3, 2] = fall
    B_[1], B_[3] = push
    return Posture(q, atan2(-arm[0], arm[1]), length, A_, B_)


class Schedule:
    """Ganho do LQR e pitch de equilíbrio interpolados pelo comprimento da perna."""

    def __init__(self, legs, distance=0.10, effort=EFFORT, count=9):
        self.lengths = np.linspace(SHORT, LONG, count)
        postures = [posture(legs, float(servo_for(length))) for length in self.lengths]
        self.gains = np.array([item.gain(distance, effort) for item in postures])
        self.equilibria = np.array([item.equilibrium for item in postures])

    def __call__(self, length):
        gain = np.array([np.interp(length, self.lengths, column) for column in self.gains.T])
        return gain, float(np.interp(length, self.lengths, self.equilibria))
