#!/usr/bin/env python3
"""Prepara dois mundos que só diferem no atrito e confere os CSVs do Harmonic."""

import argparse
import csv
import json
import math
from pathlib import Path
from statistics import median
import xml.etree.ElementTree as ET

DEFAULT_MODEL = Path(__file__).resolve().parents[1] / "simuladores" / "diferencial.sdf"
FLOORS = {"aderente": 1.0, "liso": 0.05}
WHEELS = "motor_esq", "motor_dir"
WHEEL_DAMPING = 0.005  # N·m·s/rad, a mesma perda viscosa das rodas no MuJoCo (mujoco_diferencial.py)


def add_wheel_damping(robot: ET.Element) -> None:
    """Sem esta perda, a roda que patina dispara (33 m/s na borda) e o robô gira."""
    for name in WHEELS:
        axis = robot.find(f"joint[@name='{name}']/axis")
        if axis is None:
            raise ValueError(f"Junta {name} não encontrada")
        dynamics = axis.find("dynamics")
        if dynamics is None:
            dynamics = ET.SubElement(axis, "dynamics")
        damping = dynamics.find("damping")
        if damping is None:
            damping = ET.SubElement(dynamics, "damping")
        damping.text = str(WHEEL_DAMPING)


def model_source(base: Path, outdir: Path) -> None:
    outdir.mkdir(parents=True, exist_ok=True)
    for label, mu in FLOORS.items():
        root = ET.parse(base)
        world = root.getroot().find("world")
        if world is None:
            raise ValueError("Esperado um único mundo no SDF")
        # Motor por torque: não usar o controlador de velocidade DiffDrive.
        robot = world.find("model[@name='base_diferencial']")
        if robot is None:
            raise ValueError("Modelo base_diferencial não encontrado")
        for plugin in list(robot.findall("plugin")):
            robot.remove(plugin)
        ET.SubElement(robot, "plugin", filename="libPatinagem.so", name="Patinagem")
        add_wheel_damping(robot)
        # Mantenha o apoio passivo como veio no modelo; só mu/mu2 no piso variam.
        floor = world.find("model[@name='piso']/link/collision")
        if floor is None:
            raise ValueError("Colisão do piso não encontrada")
        surface = floor.find("surface")
        if surface is None:
            surface = ET.SubElement(floor, "surface")
        friction = surface.find("friction")
        if friction is None:
            friction = ET.SubElement(surface, "friction")
        ode = friction.find("ode")
        if ode is None:
            ode = ET.SubElement(friction, "ode")
        for key in ("mu", "mu2"):
            val = ode.find(key)
            if val is None:
                val = ET.SubElement(ode, key)
            val.text = str(mu)
        ET.indent(root)
        root.write(outdir / f"{label}.sdf", encoding="utf-8", xml_declaration=True)


def summarize(path: Path) -> dict:
    with path.open(newline="", encoding="utf-8") as fp:
        all_rows = [{k: float(v) for k, v in row.items()} for row in csv.DictReader(fp)]
    if any(not math.isfinite(v) for row in all_rows for v in row.values()):
        raise ValueError(f"{path}: valor não finito")
    rows = [row for row in all_rows if 0.65 <= row["t_s"] <= 1.55]
    if not (85 <= len(rows) <= 92):
        raise ValueError(f"{path}: janela de 0,90 s a 100 Hz incompleta ({len(rows)} linhas)")
    if any(not math.isclose(row["tau_nm_por_roda"], 0.10) for row in rows):
        raise ValueError(f"{path}: torque inesperado")
    if any(a["t_s"] >= b["t_s"] for a, b in zip(rows, rows[1:])):
        raise ValueError(f"{path}: tempo não monotônico")
    yaw0 = rows[0]["yaw_rad"]
    return {
        "amostras": len(rows),
        "v_base_mediana_m_s": median(row["v_base_m_s"] for row in rows),
        "r_omega_esq_mediana_m_s": median(row["r_omega_esq_m_s"] for row in rows),
        "r_omega_dir_mediana_m_s": median(row["r_omega_dir_m_s"] for row in rows),
        "erro_esq_mediana_m_s": median(
            abs(row["r_omega_esq_m_s"] - row["v_base_m_s"]) for row in rows
        ),
        "erro_dir_mediana_m_s": median(
            abs(row["r_omega_dir_m_s"] - row["v_base_m_s"]) for row in rows
        ),
        "delta_x_m": rows[-1]["x_m"] - rows[0]["x_m"],
        "max_desvio_yaw_graus": math.degrees(
            max(abs(math.remainder(row["yaw_rad"] - yaw0, 2 * math.pi)) for row in rows)
        ),
    }


def check(results: dict) -> None:
    high, low = (results[key] for key in FLOORS)
    if max(high["max_desvio_yaw_graus"], low["max_desvio_yaw_graus"]) > 5.0:
        raise ValueError("O robô virou mais de 5°: comparação não é aproximadamente reta")
    if not high["delta_x_m"] > low["delta_x_m"] >= 0:
        raise ValueError("O piso aderente não produziu maior deslocamento longitudinal")
    for side in ("esq", "dir"):
        col = f"erro_{side}_mediana_m_s"
        if not (low[col] > 0.1 and low[col] >= 3 * high[col]):
            raise ValueError(f"Roda {side}: a maior patinagem no piso liso não foi confirmada")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("gerar", "conferir"))
    parser.add_argument("directory", type=Path)
    parser.add_argument("--modelo", type=Path, default=DEFAULT_MODEL)
    args = parser.parse_args()
    if args.action == "gerar":
        model_source(args.modelo, args.directory)
    else:
        results = {key: summarize(args.directory / f"{key}.csv") for key in FLOORS}
        print(json.dumps(results, ensure_ascii=False, indent=2))
        check(results)


if __name__ == "__main__":
    main()
