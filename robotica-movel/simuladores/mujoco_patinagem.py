"""Robótica Móvel 02: mesmo torque, pisos com aderências diferentes."""
import argparse
import csv
import math
from pathlib import Path
import xml.etree.ElementTree as ET

import mujoco as mj
import numpy as np
from mujoco_diferencial import XML  # mesma geometria, massas, juntas e rodízio

TORQUE = 0.10  # N·m por roda, aplicado no eixo
NOMES = ("left", "right")
PISOS = {"aderente": .80, "liso": .05}
SETTLE = .5
DURATION = 1.
SAMPLE = .01


def modelo(coef):
    arvore = ET.fromstring(XML)
    piso = arvore.find("./worldbody/geom")
    piso.set("name", "piso")
    contato = ET.SubElement(arvore, "contact")
    for nome in NOMES:
        roda = arvore.find(f".//body[@name='{nome}']/geom")
        roda.set("name", f"pneu_{nome}")
        # Pares explícitos: o atrito de cada pneu é coef nos dois eixos
        # tangenciais, independentemente da regra de mistura dos geoms.
        ET.SubElement(contato, "pair", geom1="piso", geom2=f"pneu_{nome}",
                      condim="3", friction=f"{coef} {coef} .005 .0001 .0001")

    # O rodízio passivo mantém exatamente o mesmo contato nos dois ensaios.
    rodizio = arvore.find(".//body[@name='base']/geom[@type='sphere']")
    rodizio.set("name", "rodizio")
    ET.SubElement(contato, "pair", geom1="piso", geom2="rodizio",
                  condim="3", friction=".005 .005 .0001 .0001 .0001")
    atuadores = arvore.find("./actuator")
    atuadores.clear()
    for nome in NOMES:
        ET.SubElement(atuadores, "motor", joint=nome, gear="1")
    return mj.MjModel.from_xml_string(ET.tostring(arvore, encoding="unicode"))


def medir(nome_piso, coef):
    m = modelo(coef)
    d = mj.MjData(m)
    dt = m.opt.timestep
    for _ in range(round(SETTLE / dt)):
        mj.mj_step(m, d)

    def pose():
        pos = np.stack([d.body(n).xpos.copy() for n in ("base", *NOMES)])
        direcao = d.body("base").xmat.reshape(3, 3)[:2, 0].copy()
        return pos, direcao / np.linalg.norm(direcao)

    mj.mj_forward(m, d)
    pos0, frente0 = pose()
    origem = pos0[0].copy()
    t0 = d.time
    d.ctrl[:] = TORQUE
    raios = np.array([m.geom(f"pneu_{n}").size[0] for n in NOMES])
    registros = []
    for _ in range(round(DURATION / SAMPLE)):
        ang0 = np.array([d.joint(n).qpos[0] for n in NOMES])
        t_anterior = d.time
        for _ in range(round(SAMPLE / dt)):
            mj.mj_step(m, d)
        mj.mj_forward(m, d)
        pos, frente = pose()
        direcao = frente + frente0
        direcao /= np.linalg.norm(direcao)
        passo = d.time - t_anterior
        ang = np.array([d.joint(n).qpos[0] for n in NOMES])
        v_periferia = raios * (ang - ang0) / passo
        # Diferencie posições mundiais das rodas, sem usar angular/encoders,
        # e projete no +x horizontal do chassi (média dos extremos).
        v_centro = ((pos[1:, :2] - pos0[1:, :2]) @ direcao) / passo
        yaw = math.degrees(math.atan2(frente[1], frente[0]))
        for i, lado in enumerate(("esquerda", "direita")):
            registros.append(dict(piso=nome_piso, mu=coef, t_s=d.time - t0,
                                  roda=lado, torque_Nm=TORQUE, x_m=pos[0, 0] - origem[0],
                                  y_m=pos[0, 1] - origem[1], yaw_graus=yaw,
                                  periferia_m_s=v_periferia[i],
                                  centro_m_s=v_centro[i],
                                  delta_m_s=v_periferia[i] - v_centro[i]))
        pos0, frente0 = pos, frente
    return registros


def resumo(registros):
    # Descarte o começo do degrau e compare a mesma janela nos dois pisos.
    janela = [r for r in registros if r["t_s"] >= .2 - 1e-8]
    return dict(x_m=registros[-1]["x_m"],
                yaw_graus=registros[-1]["yaw_graus"],
                max_abs_yaw_graus=max(abs(r["yaw_graus"]) for r in registros),
                periferia_m_s=np.mean([r["periferia_m_s"] for r in janela]),
                centro_m_s=np.mean([r["centro_m_s"] for r in janela]),
                delta_abs_m_s=np.mean([abs(r["delta_m_s"]) for r in janela]),
                **{f"delta_abs_{lado}_m_s": np.mean(
                   [abs(r["delta_m_s"]) for r in janela if r["roda"] == lado])
                   for lado in ("esquerda", "direita")})


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--csv", type=Path, help="salva séries por amostra e por roda")
    args = cli.parse_args()
    dados = {piso: medir(piso, coef) for piso, coef in PISOS.items()}
    totais = {piso: resumo(rs) for piso, rs in dados.items()}
    print(f"MuJoCo {mj.__version__} | {TORQUE:.2f} N·m/roda | {DURATION:g} s")
    print("Médias: janela de 0,20 a 1,00 s. Posição e yaw: fim do ensaio.")
    for piso, r in totais.items():
        print(f"{piso} (μ={PISOS[piso]:.2f}) | "
              + " | ".join(f"{chave}={valor:.4f}" for chave, valor in r.items()))
    assert all(len(rs) == 200 for rs in dados.values())
    assert all(np.isfinite(v) for d in totais.values() for v in d.values())
    assert all(d["max_abs_yaw_graus"] < 1. for d in totais.values())
    a, b = totais["aderente"], totais["liso"]
    assert a["x_m"] > b["x_m"] > 0
    for lado in ("esquerda", "direita"):
        k = f"delta_abs_{lado}_m_s"
        assert b[k] > a[k] + .15
    if args.csv:
        linhas = [r for rs in dados.values() for r in rs]
        with args.csv.open("w", newline="", encoding="utf-8") as destino:
            w = csv.DictWriter(destino, fieldnames=list(linhas[0]))
            w.writeheader()
            w.writerows(linhas)


if __name__ == "__main__":
    main()
