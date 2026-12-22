"""Ajusta PID, LQR e MPC nos mesmos robôs de validação e guarda o melhor de cada: python -m sim.arena_tune"""

import json
import sys
from concurrent.futures import ProcessPoolExecutor
from itertools import product

import numpy as np

from .body_bench import evaluate
from .rl_train import FOLDER, VALIDATION

DISTANCES, EFFORTS = (0.01, 0.02, 0.03, 0.05, 0.10), (0.001, 0.002, 0.003, 0.004, 0.006, 0.0125)
GRID = {
    "pid": list(product((20, 24, 28, 32), (1, 2, 3, 4), (3, 4, 6), (5, 8, 12))),
    "clássico": list(product(DISTANCES, EFFORTS)),
    "mpc": list(product(DISTANCES, EFFORTS)),
    "nmpc": list(product(DISTANCES, EFFORTS)),
}


def score(name, robots=40):
    """Retorno médio, a mesma régua que treina a rede."""
    return float(np.mean([run["reward"] for run in evaluate(name, range(VALIDATION, VALIDATION + robots))]))


def main():
    workers = int(sys.argv[1]) if len(sys.argv) > 1 else 8
    result = {}
    with ProcessPoolExecutor(workers) as pool:
        for kind, grid in GRID.items():
            names = [" ".join([kind, *map(str, values)]) for values in grid]
            ranking = sorted(zip(pool.map(score, names), names), reverse=True)
            result[kind] = [[name, round(value, 1)] for value, name in ranking]
            print(kind, result[kind][:3], "pior", result[kind][-1], flush=True)
    (FOLDER / "arena.json").write_text(json.dumps(result, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
