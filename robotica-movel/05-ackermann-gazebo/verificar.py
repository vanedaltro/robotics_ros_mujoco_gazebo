"""Troca o plugin interativo por um replay determinístico e confere a telemetria."""
import csv
import json
import math
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

def preparar(out, model):
    tree = ET.parse(model)
    carro = tree.find(".//model[@name='base_ackermann']")
    stock = carro.find("plugin[@name='gz::sim::systems::AckermannSteering']")
    if stock is None:
        raise ValueError("Plugin Ackermann padrão ausente")
    carro.remove(stock)
    ET.SubElement(carro, "plugin", filename="AckermannLab", name="AckermannLab")
    tree.write(out / "ackermann-lab.sdf", encoding="unicode")

def require(condition, message):
    if not condition:
        raise ValueError(message)

def conferir(out):
    checks = {}
    for mode in ("reta", "curva"):
        with (out / (mode + ".csv")).open(newline="") as stream:
            data = [{k: float(v) for k, v in row.items()} for row in csv.DictReader(stream)]
        require(len(data) == 3001, f"{mode}: amostras incorretas: {len(data)}")
        a, b = data[0], data[-1]
        require(math.isclose(b["tempo_s"] - a["tempo_s"], 3., abs_tol=1e-8),
                f"{mode}: duração não é 3 s")
        require(all(math.isfinite(v) for row in data for v in row.values()),
                f"{mode}: leitura não finita")
        turn = mode == "curva"
        radius = .60 / math.tan(math.pi / 6)
        heading = .60 / radius if turn else 0.
        goal = (radius * math.sin(heading), radius * (1 - math.cos(heading)), heading) if turn else (.60, 0., 0.)
        dx, dy = b["x_m"] - a["x_m"], b["y_m"] - a["y_m"]
        theta = a["yaw_rad"]
        pose = (dx * math.cos(theta) + dy * math.sin(theta),
                -dx * math.sin(theta) + dy * math.cos(theta),
                math.remainder(b["yaw_rad"] - theta, 2 * math.pi))
        targets = [math.atan2(.60, radius - side * .15) if turn else 0.
                   for side in (1, -1)]
        expected_drive = [4 * (1 - side * .15 / radius) if turn else 4.
                          for side in (1, -1)]
        steer = [b[k] for k in ("delta_e_rad", "delta_d_rad")]
        measured_drive = [(b[k] - a[k]) / 3 for k in ("roda_e_rad", "roda_d_rad")]
        steer_error = max(abs(k - t) for k, t in zip(steer, targets))
        drive_error = max(abs(k - t) for k, t in zip(measured_drive, expected_drive))
        pos_error = math.hypot(pose[0] - goal[0], pose[1] - goal[1])
        yaw_error = abs(math.remainder(pose[2] - goal[2], 2 * math.pi))
        checks[mode] = {
            "amostras": len(data), "ideal_xy_m_yaw_rad": goal, "mundo_xy_m_yaw_rad": pose,
            "erro_distancia_m": pos_error, "erro_yaw_deg": math.degrees(yaw_error),
            "esterco_medido_deg": list(map(math.degrees, steer)),
            "esterco_alvo_deg": list(map(math.degrees, targets)),
            "rodas_traseiras_rad_s": measured_drive,
            "rodas_traseiras_alvo_rad_s": expected_drive,
            "passou": steer_error < math.radians(2.) and drive_error < .35
                       and pos_error < .10 and yaw_error < math.radians(12.),
        }
    return checks

if __name__ == "__main__":
    command, out, *args = sys.argv[1:]
    out = Path(out)
    if command == "preparar":
        preparar(out, Path(args[0]))
    elif command == "conferir":
        results = conferir(out)
        print(json.dumps(results, indent=2))
        sys.exit(0 if all(r["passou"] for r in results.values()) else 1)
    else:
        raise SystemExit("Use preparar SAIDA MODELO ou conferir SAIDA")
