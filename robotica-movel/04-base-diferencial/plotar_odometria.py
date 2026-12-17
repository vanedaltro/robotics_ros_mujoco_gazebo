"""Gera gráfico das três trajetórias a partir do CSV do ensaio MuJoCo."""
import argparse
import csv
from pathlib import Path

import matplotlib.pyplot as plt

p = argparse.ArgumentParser(description=__doc__)
p.add_argument("csv", type=Path)
p.add_argument("png", type=Path)
args = p.parse_args()

with args.csv.open(encoding="utf-8") as f:
    linhas = list(csv.DictReader(f))
fig, axs = plt.subplots(1, 3, figsize=(12, 4.8), layout="constrained")
fig.patch.set_facecolor("#f0f5f4")
cores = {"comando":"#1e6172", "odometria":"#ad6000", "mundo":"#8c388a"}
etiquetas = {"comando":"Comando ideal", "odometria":"Odometria das rodas", "mundo":"Pose mundial"}
for i, (ax, caso, titulo) in enumerate(zip(axs, ("reta", "giro", "curva"),
               ("A · Reta", "B · Giro no lugar", "C · Curva de 90°"))):
    ax.set_title(titulo, loc="left", fontweight="bold", fontsize=12)
    ax.set_facecolor("#fbfdfc")
    rs = [r for r in linhas if r["caso"] == caso]
    for k, cor in cores.items():
        escala = 1 if caso == "giro" else 100
        x = [float(r[f"{k}_x_m"]) * escala for r in rs]
        y = [float(r[f"{k}_y_m"]) * escala for r in rs]
        if caso == "reta":
            x, y = [float(r["t_s"]) for r in rs], x
        if caso == "giro":
            x = [float(r["t_s"]) for r in rs]
            y = [float(r[f"{k}_yaw_graus"]) for r in rs]
        ax.plot(x, y, label=etiquetas[k], color=cor, linewidth=2,
                linestyle={"comando":"-","odometria":"--","mundo":":"}[k])
        ax.scatter([x[-1]], [y[-1]], color=cor, s=28, zorder=4)
    ax.set_xlabel("x em relação à partida (cm)" if caso == "curva" else "Tempo (s)")
    ax.set_ylabel({"reta":"Avanço x (cm)","giro":"Orientação θ (°)","curva":"y em relação à partida (cm)"}[caso])
    if caso == "curva":
        ax.set_aspect("equal", adjustable="box")
        ax.set_xlim(-4, 48)
        ax.set_ylim(-4, 48)
    ax.grid(alpha=.25)
axs[0].legend(loc="upper left", frameon=False, fontsize=9)
fig.suptitle("Três formas de acompanhar o mesmo robô", fontweight="bold", fontsize=19)
fig.savefig(args.png, dpi=145, bbox_inches="tight")
