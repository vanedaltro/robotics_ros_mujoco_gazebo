"""MJCF da etapa A, gerado das referências em SI."""
import json
from pathlib import Path
from xml.etree import ElementTree as ET

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SIDES = ("left", "right")


def read_config(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def vector(values):
    return " ".join(f"{value:.12g}" for value in values)


def boxes(ref, cfg):
    sizes = {"trunk": ref["body_dimensions_xyz_m"], "head": ref["head_dimensions_xyz_m"]}
    origins = ref["neutral_origins_world_m"]
    trunk = np.array(origins["trunk"])
    masses = ref["mass_estimates_kg"]
    yield "trunk", masses["trunk_incl_servos"], cfg["trunk_center_m"], sizes["trunk"]
    head = np.array(origins["head"]) - trunk + cfg["head_center_m"]
    yield "head", masses["head"], head, sizes["head"]
    leg = cfg["leg_boxes"]
    shin_mass = masses["each_leg_incl_wheel"] - masses["each_wheel_tire"]
    shin_mass -= leg["arm"]["mass_kg"] + leg["guide"]["mass_kg"]
    for side, sign in zip(SIDES, (1, -1)):
        for part, settings in leg.items():
            name = f"{part}_{side}"
            center = np.array(origins[name]) - trunk + np.array(settings["center_m"]) * [1, sign, 1]
            mass = shin_mass if part == "shin" else settings["mass_kg"]
            yield name, mass, center, settings["size_m"]


def suspended_inertia(parts):
    mass = sum(item[1] for item in parts)
    center = sum(m * np.array(p) for _, m, p, _ in parts) / mass
    tensor = np.zeros((3, 3))
    for _, m, position, size in parts:
        squares = np.square(size)
        offset = np.array(position) - center
        tensor += np.diag(m / 12 * (squares.sum() - squares))
        tensor += m * (np.dot(offset, offset) * np.eye(3) - np.outer(offset, offset))
    return mass, center, tensor


def add_mesh(parent, assets, ref, name, pos, rgba):
    ET.SubElement(assets, "mesh", name=name, file=str(ROOT / ref["visual_files"][name]))
    ET.SubElement(parent, "geom", type="mesh", mesh=name, pos=vector(pos), rgba=rgba,
                  group="2", contype="0", conaffinity="0", mass="0")


def build_xml(ref, cfg, cad=False):
    origins = ref["neutral_origins_world_m"]
    trunk_origin = np.array(origins["trunk"])
    parts = list(boxes(ref, cfg))
    mass, center, inertia = suspended_inertia(parts)
    root = ET.Element("mujoco", model="R180 V7 - Etapa A")
    ET.SubElement(root, "compiler", angle="radian", inertiafromgeom="false")
    ET.SubElement(root, "option", timestep=str(cfg["timestep_s"]),
                  gravity=f"0 0 {-cfg['gravity_m_s2']}", integrator="implicitfast")
    vis = ET.SubElement(root, "visual")
    ET.SubElement(vis, "global", offwidth="960", offheight="540", azimuth="128", elevation="-18")
    assets = ET.SubElement(root, "asset")
    ET.SubElement(assets, "texture", name="grid", type="2d", builtin="checker",
                  rgb1=".21 .25 .30", rgb2=".29 .34 .39", width="128", height="128")
    ET.SubElement(assets, "material", name="floor", texture="grid", texrepeat="5 5", reflectance=".05")
    world = ET.SubElement(root, "worldbody")
    ET.SubElement(world, "light", pos="0 -0.3 0.6", dir="0 0.3 -0.6", directional="true")
    ET.SubElement(world, "geom", name="floor", type="plane", size="0 0 .05",
                  material="floor", contype="1", conaffinity="2", friction=vector(cfg["floor_friction"]))
    trunk = ET.SubElement(world, "body", name="trunk", pos=vector(trunk_origin))
    ET.SubElement(trunk, "freejoint", name="base")
    ET.SubElement(trunk, "inertial", pos=vector(center), mass=str(mass),
                  fullinertia=vector([*inertia.diagonal(), inertia[0, 1], inertia[0, 2], inertia[1, 2]]))
    for name, _, position, size in parts:
        rgba = ".16 .56 .75 1" if name in ("trunk", "head") else ".4 .47 .53 1"
        ET.SubElement(trunk, "geom", name=f"guard_{name}", type="box",
                      pos=vector(position), size=vector(np.array(size) / 2),
                      contype="2", conaffinity="0", rgba="0 0 0 0" if cad else rgba)
        if cad:
            add_mesh(trunk, assets, ref, name, np.array(origins[name]) - trunk_origin, rgba)
    actuators = ET.SubElement(root, "actuator")
    for side in SIDES:
        add_wheel(trunk, assets, actuators, ref, cfg, side, cad)
    ET.indent(root)
    return ET.tostring(root, encoding="unicode")


def add_wheel(trunk, assets, actuators, ref, cfg, side, cad):
    name = f"wheel_{side}"
    origins = ref["neutral_origins_world_m"]
    pos = np.array(origins[name]) - origins["trunk"]
    wheel = ET.SubElement(trunk, "body", name=name, pos=vector(pos))
    radius, width = ref["wheel_radius_m"], cfg["wheel_width_m"]
    mass = ref["mass_estimates_kg"]["each_wheel_tire"]
    axial = mass * radius**2 / 2
    transverse = mass * (3 * radius**2 + width**2) / 12
    ET.SubElement(wheel, "inertial", pos="0 0 0", mass=str(mass),
                  diaginertia=vector([transverse, axial, transverse]))
    ET.SubElement(wheel, "joint", name=name, type="hinge", axis="0 1 0",
                  damping=str(cfg["wheel_damping_Nm_s_rad"]))
    ET.SubElement(wheel, "geom", name=f"tire_{side}", type="cylinder",
                  size=vector([radius, width / 2]), zaxis="0 1 0",
                  contype="2", conaffinity="0", friction=vector(cfg["floor_friction"]),
                  rgba="0 0 0 0" if cad else ".13 .15 .17 1")
    if cad:
        add_mesh(wheel, assets, ref, name, [0, 0, 0], ".20 .25 .3 1")
    limit = cfg["wheel_torque_limit_Nm"]
    ET.SubElement(actuators, "motor", name=name, joint=name,
                  ctrllimited="true", ctrlrange=vector([-limit, limit]))
