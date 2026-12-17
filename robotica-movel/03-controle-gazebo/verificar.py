"""Valida a telemetria do laboratório de controle em Gazebo."""
import argparse
import csv
import json
import math
from pathlib import Path

DT = .01


def resumo(path):
    with path.open(newline="") as fp:
        rows = [{k: float(v) for k, v in row.items()} for row in csv.DictReader(fp)]
    if len(rows) != 2000:
        raise ValueError(f"{path}: esperadas 2000 amostras a 100 Hz, recebidas {len(rows)}")
    for i, row in enumerate(rows, 1):
        if any(not math.isfinite(v) for v in row.values()):
            raise ValueError(f"{path}: valor não finito")
        if abs(row["t_s"] - i * DT) > 1e-7 or row["meta_m_s"] != (3 if i <= 200 else 1):
            raise ValueError(f"{path}: tempo ou troca de meta incorretos")
        raw, applied = row["torque_pedido_nm"], row["torque_aplicado_nm"]
        if abs(applied - max(-.10, min(raw, .10))) > 1e-9:
            raise ValueError(f"{path}: saturação incorreta")
    # Para acomodação usamos o último instante que ainda ficou fora da banda.
    after = rows[200:]
    outside = [row["t_s"] for row in after if abs(row["v_m_s"] - 1.0) > .02]
    return {
        "amostras": len(rows),
        "tempo_com_corte_s": sum(abs(r["torque_pedido_nm"]) > .100000000001 for r in rows) * DT,
        "tempo_acomodacao_aprox_s": None if outside and outside[-1] >= 20
                                     else (outside[-1] - 2 if outside else 0.0),
        "integral_no_fim_da_meta_alta_nm": rows[199]["integral_nm"],
        "velocidade_final_m_s": rows[-1]["v_m_s"],
    }


def validar(data):
    pi, anti = data["pi"], data["anti"]
    if not (.15 < pi["integral_no_fim_da_meta_alta_nm"] < .30 and
            abs(anti["integral_no_fim_da_meta_alta_nm"]) < 1e-8):
        raise ValueError("A contribuição integral durante a meta irreal não se separou")
    for mode in (pi, anti):
        if abs(mode["velocidade_final_m_s"] - 1) > .02:
            raise ValueError("O controle não acompanhou a meta final")
    if not (.0 < anti["tempo_com_corte_s"] < pi["tempo_com_corte_s"] - .8):
        raise ValueError("O anti-windup não reduziu o tempo de corte")
    a, b = pi["tempo_acomodacao_aprox_s"], anti["tempo_acomodacao_aprox_s"]
    if a is None or b is None or b >= a:
        raise ValueError("O anti-windup não melhorou a acomodação neste cenário")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("directory", type=Path)
    args = ap.parse_args()
    data = {key: resumo(args.directory / f"{key}.csv") for key in ("pi", "anti")}
    print(json.dumps(data, indent=2, ensure_ascii=False))
    validar(data)
