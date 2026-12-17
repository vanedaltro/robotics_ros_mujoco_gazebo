"""Verifica geometria, encoders e isolamento dos eixos da plataforma Mecanum."""
import csv
import json
import math
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

CASES = {
    "frente": ((.40, 0., 0.), (4., 4., 4., 4.)),
    "lateral": ((0., .40, 0.), (-4., 4., 4., -4.)),
    "giro": ((0., 0., .60), (-1.86, 1.86, -1.86, 1.86)),
}

def require(condition, message):
    if not condition:
        raise ValueError(message)

def preparar(out, model):
    t = ET.parse(model)
    car = t.find(".//model[@name='base_mecanum']")
    require(car is not None and len(car.findall("joint")) == 52, "São quatro motores e 48 pinos livres")
    stock = car.findall("plugin[@name='gz::sim::systems::JointController']")
    require(len(stock) == 4, "Esperados quatro controladores interativos")
    for plugin in stock:
        car.remove(plugin)
    ET.SubElement(car, "plugin", filename="MecanumLab", name="MecanumLab")
    t.write(out / "mecanum-lab.sdf", encoding="unicode")

def relative_pose(a, b):
    dx, dy = b["x_m"] - a["x_m"], b["y_m"] - a["y_m"]
    theta = a["yaw_rad"]
    return (dx * math.cos(theta) + dy * math.sin(theta),
            -dx * math.sin(theta) + dy * math.cos(theta),
            math.remainder(b["yaw_rad"] - theta, math.tau))

def telemetria(source):
    with source.open(newline="") as stream:
        rows = [{k: float(v) for k, v in row.items()} for row in csv.DictReader(stream)]
    require(len(rows) == 2001, f"{source.name}: esperadas 2001 amostras; recebidas {len(rows)}")
    require(all(math.isfinite(v) for row in rows for v in row.values()),
            f"{source.name}: leitura não finita")
    a, b = rows[0], rows[-1]
    require(math.isclose(b["tempo_s"] - a["tempo_s"], 2., abs_tol=1e-8),
            f"{source.name}: duração não é 2 s")
    pose = relative_pose(a, b)
    measured = [(b[k] - a[k]) / 2 for k in ("fl_rad", "fr_rad", "rl_rad", "rr_rad")]
    height = (min(r["z_m"] for r in rows), max(r["z_m"] for r in rows))
    return pose, measured, height

def avaliar(modo, pose, measured, height):
    ideal, setpoints = CASES[modo]
    pos_error = math.hypot(pose[0] - ideal[0], pose[1] - ideal[1])
    yaw_err = abs(math.degrees(math.remainder(pose[2] - ideal[2], math.tau)))
    wheel_error = max(abs(a - b) for a, b in zip(measured, setpoints))
    x, y, yaw = pose
    # Congelar critérios antes da execução: direção positiva e movimento lateral/
    # longitudinal dominante; no giro, rotação positiva com translação menor que 10 cm.
    if modo == "frente":
        isolated = x > .10 and abs(y) < .5 * x and abs(yaw) < math.radians(12.)
    elif modo == "lateral":
        isolated = y > .10 and abs(x) < .5 * y and abs(yaw) < math.radians(12.)
    else:
        isolated = yaw > math.radians(10.) and math.hypot(x, y) < .10
    wheels_ok = wheel_error < .35
    height_ok = .025 < height[0] <= height[1] < .075
    return {
        "amostras": 2001, "ideal_xy_m_yaw_rad": ideal, "mundo_xy_m_yaw_rad": pose,
        "erro_distancia_m": pos_error, "erro_yaw_deg": yaw_err,
        "rodas_alvo_rad_s": setpoints, "rodas_medidas_rad_s": measured,
        "altura_min_max_m": height, "isolamento_ok": isolated,
        "encoders_ok": wheels_ok, "altura_ok": height_ok,
        "passou": isolated and wheels_ok and height_ok,
    }

def conferir(out):
    return {m: avaliar(m, *telemetria(out / f"{m}.csv")) for m in CASES}

if __name__ == "__main__":
    cmd, out, *args = sys.argv[1:]
    out = Path(out)
    if cmd == "preparar":
        preparar(out, Path(args[0]))
    elif cmd == "conferir":
        answers = conferir(out)
        print(json.dumps(answers, indent=2))
        sys.exit(0 if all(row["passou"] for row in answers.values()) else 1)
    else:
        raise SystemExit("Use preparar SAIDA MODELO ou conferir SAIDA")
