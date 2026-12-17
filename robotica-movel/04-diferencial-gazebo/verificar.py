"""Compara previsão cinemática, odometria das juntas e pose mundial."""
import argparse
import csv
import json
import math
from pathlib import Path
import xml.etree.ElementTree as ET

R, B, DT = .05, .30, .001
BASE = Path(__file__).resolve().parents[1] / "simuladores" / "diferencial.sdf"
CASES = {"reta": (2.0, 2.0, 3000), "giro": (-3.0, 3.0, 1571), "curva": (2.0, 4.0, 4712)}


def delta(angle):
    return math.remainder(angle, math.tau)


def step(state, dl, dr):
    """Integra um incremento dos encoders; dl/dr são ângulos em rad."""
    x, y, yaw = state
    ds = R * (dr + dl) / 2
    dyaw = R * (dr - dl) / B
    h = dyaw / 2
    half_sinc = math.sin(h) / h if abs(h) > 1e-10 else 1.
    return (x + ds * half_sinc * math.cos(yaw + h),
            y + ds * half_sinc * math.sin(yaw + h),
            yaw + dyaw)


def preparar(base, dest):
    tree = ET.parse(base)
    model = tree.getroot().find("world/model[@name='base_diferencial']")
    if model is None:
        raise ValueError("Base diferencial não encontrada no SDF")
    old = model.find("plugin[@name='gz::sim::systems::DiffDrive']")
    if old is None:
        raise ValueError("Plugin DiffDrive esperado não encontrado")
    model.remove(old)
    ET.SubElement(model, "plugin", filename="libRodas.so", name="Rodas")
    ET.indent(tree)
    dest.mkdir(parents=True, exist_ok=True)
    tree.write(dest / "rodas.sdf", encoding="utf-8", xml_declaration=True)


def desvio(p, q):
    return {"distancia_m": math.hypot(p[0] - q[0], p[1] - q[1]),
            "angulo_rad": abs(delta(p[2] - q[2]))}


def medir(case, path):
    wl, wr, nsteps = CASES[case]
    with path.open(newline="") as fp:
        rows = [{k: float(v) for k, v in row.items()} for row in csv.DictReader(fp)]
    if len(rows) != nsteps + 1 or any(not math.isfinite(v) for r in rows for v in r.values()):
        raise ValueError(f"{path}: contagem ou valor inválido")
    if not math.isclose(rows[0]["tempo_s"], .3, abs_tol=1e-8):
        raise ValueError(f"{path}: instante inicial deveria ser 0,30 s")
    if any(not math.isclose(b["tempo_s"] - a["tempo_s"], DT, abs_tol=1e-8)
           for a, b in zip(rows, rows[1:])):
        raise ValueError(f"{path}: relógio de simulação não avançou a {DT} s")
    enc = (0.0, 0.0, 0.0)
    total_esq = total_dir = 0.0
    for a, b in zip(rows, rows[1:]):
        dl = delta(b["theta_esq_rad"] - a["theta_esq_rad"])
        dr = delta(b["theta_dir_rad"] - a["theta_dir_rad"])
        total_esq += dl
        total_dir += dr
        enc = step(enc, dl, dr)
    a, b = rows[0], rows[-1]
    dx, dy = b["x_m"] - a["x_m"], b["y_m"] - a["y_m"]
    c, s = math.cos(a["yaw_rad"]), math.sin(a["yaw_rad"])
    # Transforma deslocamento medido no mundo para frame do chassi em t0.
    world = (c*dx + s*dy, -s*dx + c*dy, delta(b["yaw_rad"] - a["yaw_rad"]))
    duration = b["tempo_s"] - a["tempo_s"]
    ideal = step((0.0, 0.0, 0.0), wl * duration, wr * duration)
    return {
        "amostras": len(rows),
        "tempo_s": duration,
        "comando_rad_s": (wl, wr),
        "omega_media_encoder_rad_s": (total_esq / duration, total_dir / duration),
        "ideal_pose_xy_m_yaw_rad": ideal,
        "encoder_pose_xy_m_yaw_rad": enc,
        "mundo_pose_xy_m_yaw_rad": world,
        "erro_mundo_vs_ideal": desvio(world, ideal),
        "erro_encoder_vs_mundo": desvio(enc, world),
    }


def validar(results):
    for case, data in results.items():
        for cmd, measured in zip(data["comando_rad_s"], data["omega_media_encoder_rad_s"]):
            if abs(cmd - measured) > .35:
                raise ValueError(f"{case}: encoder não acompanhou comando (erro > 0,35 rad/s)")
        # Critério de aceitação pré-definido. O resultado não precisa ser
        # idêntico: medimos pose real de um modelo físico com contato.
        world_error = data["erro_mundo_vs_ideal"]
        if world_error["distancia_m"] > .10 or world_error["angulo_rad"] > math.radians(18):
            raise ValueError(f"{case}: pose mundial não acompanhou a trajetória esperada")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("preparar", "conferir"))
    parser.add_argument("directory", type=Path)
    parser.add_argument("--modelo", type=Path, default=BASE)
    opts = parser.parse_args()
    if opts.action == "preparar":
        preparar(opts.modelo, opts.directory)
    else:
        results = {case: medir(case, opts.directory / f"{case}.csv") for case in CASES}
        print(json.dumps(results, indent=2, ensure_ascii=False))
        validar(results)
