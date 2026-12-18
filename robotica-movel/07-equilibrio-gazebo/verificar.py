"""Valida e resume a telemetria comandada pelo plugin, sem dependências."""
import csv
import json
import math
from pathlib import Path
import statistics
import sys

MODOS = ("livre", "pd", "lqr")
RAIO = .05
FIELDS = (
    "tempo_s", "x_m", "y_m", "z_m", "theta_rad", "v_m_s", "omega_rad_s",
    "roda_e_rel_rad", "roda_d_rel_rad", "torque_pedido_nm", "torque_por_roda_nm",
)


def exigir(cond, msg):
    if not cond:
        raise ValueError(msg)


def abrir(path):
    with path.open(newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        exigir(tuple(reader.fieldnames or []) == FIELDS, f"{path}: cabeçalho inválido")
        return [{k: float(row[k]) for k in FIELDS} for row in reader]


def resumo(rows, modo):
    exigir(modo in MODOS, "modo inválido")
    exigir(4999 <= len(rows) <= 5001, f"{modo}: esperadas ~5000 amostras")
    exigir(all(math.isfinite(v) for r in rows for v in r.values()),
           f"{modo}: sinal não finito")
    a, b = rows[0], rows[-1]
    exigir(0 <= a["tempo_s"] <= .002 and 4.998 <= b["tempo_s"] <= 5.002,
           f"{modo}: duração ou início inesperado")
    exigir(all(abs(v["tempo_s"]-u["tempo_s"]-.001) < 1e-8 for u, v in zip(rows, rows[1:])),
           f"{modo}: passo fora de 1 ms")
    exigir(abs(a["theta_rad"]-.05) < .005 and abs(a["x_m"]) < .002,
           f"{modo}: não começou na condição combinada")
    exigir(abs(a["z_m"]-.05) < .005, f"{modo}: altura inicial do eixo fora do esperado")
    exigir(max(abs(r["y_m"]) for r in rows) < .002, f"{modo}: não foi uma simulação planar")
    max_torque = max(abs(r["torque_por_roda_nm"]) for r in rows)
    if modo == "livre":
        exigir(max_torque < 1e-12, "livre: houve acionamento de roda")
    else:
        exigir(max_torque > .001, f"{modo}: atuador não recebeu comando significativo")
    exigir(all(abs(r["torque_por_roda_nm"] -
                    max(-.7, min(.7, r["torque_pedido_nm"]))) < 1e-8 for r in rows),
           f"{modo}: limite de ±0,7 N.m não respeitado")
    # Associe a rotação relativa das rodas ao ângulo do chassi. Este é um
    # diagnóstico do pressuposto rolamento puro, não medida de força de contato.
    ang = lambda r: (r["roda_e_rel_rad"] + r["roda_d_rel_rad"])/2 + r["theta_rad"]
    desloc = b["x_m"]-a["x_m"]
    return dict(
        amostras=len(rows), tempo_s=b["tempo_s"],
        angulo_inicial_rad=a["theta_rad"], x_inicial_m=a["x_m"],
        deslocamento_m=desloc,
        desvio_max_m=max(abs(r["x_m"]-a["x_m"]) for r in rows),
        pico_inclinacao_graus=max(abs(math.degrees(r["theta_rad"])) for r in rows),
        inclinacao_final_graus=math.degrees(b["theta_rad"]),
        velocidade_final_media_100ms_m_s=statistics.mean(r["v_m_s"] for r in rows[-100:]),
        torque_aplicado_pico_por_roda_nm=max_torque,
        passos_saturados=sum(abs(r["torque_pedido_nm"]) > .7+1e-8 for r in rows),
        erro_odometria_roda_m=RAIO*(ang(b)-ang(a))-desloc,
        altura_eixo_min_m=min(r["z_m"] for r in rows),
        altura_eixo_max_m=max(r["z_m"] for r in rows),
    )


def conclusao(d):
    """Critérios explícitos; imprime o resumo mesmo se o ensaio não concordar."""
    livre, pd, lqr = (d[m] for m in MODOS)
    return dict(
        malha_aberta_tomba=livre["pico_inclinacao_graus"] > 25,
        pd_recupera_inclinacao=abs(pd["inclinacao_final_graus"]) < 3,
        lqr_recupera_inclinacao=abs(lqr["inclinacao_final_graus"]) < 3,
        lqr_termina_mais_perto=abs(lqr["deslocamento_m"]) < .5*abs(pd["deslocamento_m"]),
        lqr_fica_proximo_da_origem=abs(lqr["deslocamento_m"]) < .05,
        lqr_quase_para=abs(lqr["velocidade_final_media_100ms_m_s"]) < .03,
    )


if __name__ == "__main__":
    out = Path(sys.argv[1])
    d = {modo: resumo(abrir(out / f"{modo}.csv"), modo) for modo in MODOS}
    validacao = conclusao(d)
    print(json.dumps({"ensaios": d, "criterios": validacao}, indent=2,
                     ensure_ascii=False, allow_nan=False))
    if not all(validacao.values()):
        print("Gazebo divergiu dos critérios: veja CSVs, resumo e logs.", file=sys.stderr)
        sys.exit(1)
