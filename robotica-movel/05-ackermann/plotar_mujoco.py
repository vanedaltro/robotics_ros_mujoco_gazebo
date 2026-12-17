"""Gera o gráfico publicado a partir do CSV da simulação, sem refazer a física."""
import argparse
import csv
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", type=Path, default=Path("resultado-mujoco.csv"))
    parser.add_argument("--saida", type=Path, default=Path("trajetorias-mujoco.png"))
    args = parser.parse_args()
    with args.csv.open(newline="") as inp:
        rows = list(csv.DictReader(inp))
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 11})
    fig, ax = plt.subplots(figsize=(9, 5.6), layout="constrained")
    fig.patch.set_facecolor("#f2f7fc")
    ax.set_facecolor("#ffffff")
    palette = {"reta": "#7c3a9b", "esquerda": "#0c6b60", "direita": "#9f4517"}
    for n, (name, color) in enumerate(palette.items()):
        case = [r for r in rows if r["caso"] == name]
        for model, fmt in (("ideal", "--"), ("mujoco", "-")):
            x, y = ([100*float(r[f"{model}_{axis}_m"]) for r in case] for axis in "xy")
            label = {"ideal": "Cálculo ideal", "mujoco": "MuJoCo (contato com o solo)"}[model] if n == 0 else None
            ax.plot(x, y, fmt, color=color, linewidth=2.7, label=label,
                    zorder=4 if model == "ideal" else 3)
            ax.scatter(x[-1], y[-1], s=66, marker="o" if model == "ideal" else "X",
                       color=color, facecolors="white" if model == "ideal" else color, zorder=5)
        ax.annotate(name.title(), (x[-1], y[-1]), xytext=(-5, -25 if name == "direita" else 14),
                    textcoords="offset points", color=color, fontweight="bold", ha="right")
    ax.set(xlim=(-2, 64), ylim=(-22, 22), aspect="equal",
           xlabel="x (cm) · para a frente na posição inicial",
           ylabel="y (cm) · para a esquerda")
    ax.grid(color="#cad9e9", alpha=.55)
    for spine in ax.spines.values():
        spine.set_color("#b5c6d9")
    ax.legend(loc="upper left", frameon=False)
    ax.set_title("Por onde passou o centro do eixo traseiro?",
                 loc="left", fontweight="bold", fontsize=17, pad=18)
    fig.savefig(args.saida, dpi=145, facecolor=fig.get_facecolor(), bbox_inches="tight", pad_inches=.24)


if __name__ == "__main__":
    main()
