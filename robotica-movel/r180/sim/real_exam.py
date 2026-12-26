"""Compara controles no robô com defeitos de sim/real_env.py, sempre com os mesmos robôs.

python -m sim.real_exam 1005400 40 "imu giro+soma 0.03 0.003 0.06" corpo_imu_pernas_1   # primeiro robô, quantos, quem
python -m sim.real_exam prova     # a prova final, em robôs nunca usados; grava politicas/prova_real.json

O critério da prova é o de sim/imu_exam.py, agora contra cada clássico, e as três sementes precisam passar.
"""

import json
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from .body_bench import controller, episode
from .body_env import draw_body, draw_plan
from .imu_exam import SCENES, compare, toughest
from .real_env import real_world
from .rl_train import FOLDER

PART = 10
FINAL = 9_000_000
FINALISTS = {  # os ajustes dos clássicos e a candidata, a semente 1, saíram da validação
    "imu giro+soma 0.03 0.0035 0.03": "LQR", "imu mpc+soma 0.025 0.005 0.06": "MPC preciso",
    "imu mpc+soma 0.04 0.005 0.03": "MPC seguro", "imu pid 36 1.2 4 6": "PID",
    **{f"corpo_imu_mestre_ppo_{seed}": f"rede {seed}" for seed in range(3)}}
DOUBTFUL = "rampa", "degrau", "lateral", "50% além"  # sem vantagem clara na validação: mais robôs


def run(job):
    name, scene, first = job
    amount, kind = SCENES[scene]
    env, make, runs = real_world(name, bool(kind)), controller(name), []
    for seed in range(first, first + PART):
        rng = np.random.default_rng(seed)
        options = (toughest(seed, amount, kind) if kind
                   else dict(robot=draw_body(rng, amount), plan=draw_plan(rng, env.duration)))
        log = episode(env, make, seed, **options)
        runs.append((bool(log["fell"]), 1000 * float(np.mean(np.hypot(log["ahead"], log["left"])))))
    return runs


def measure(names, first, count, workers=8, scenes=tuple(SCENES)):
    """{controle: {cena: [(caiu, mm)]}}"""
    jobs = [(name, scene, first + i) for scene in scenes for name in names for i in range(0, count, PART)]
    results = {name: {scene: [] for scene in scenes} for name in names}
    with ProcessPoolExecutor(workers) as pool:
        for (name, scene, _), part in zip(jobs, pool.map(run, jobs)):
            results[name][scene] += part
    return results


def report(results, rival):
    for scene in results[rival]:
        print(scene)
        for name, scenes in results.items():
            c = compare(scenes[scene], results[rival][scene])
            print(f"  {name:34} {c['quedas']:3d} quedas ({c['so_ele']}:{c['so_outro']}, p={c['p']:.4f})"
                  f"  {c['mm']:5.1f} mm  troca {c['troca']:+.1f} ± {c['margem']:.1f}", flush=True)
    for name, scenes in results.items():
        print(f"{name:36} {sum(fell for runs in scenes.values() for fell, _ in runs)} quedas no total")


def final(first=FINAL, many=1800, few=600, path=FOLDER / "prova_real.json"):
    """Grava depois de cada cena, para uma interrupção não perder a prova."""
    results = {name: {} for name in FINALISTS}
    for scene in SCENES:
        part = measure(FINALISTS, first, many if scene in DOUBTFUL else few, workers=10, scenes=(scene,))
        for name in FINALISTS:
            results[name] |= part[name]
        path.write_text(json.dumps(results))
        print("pronta:", scene, flush=True)
    for rival in list(FINALISTS)[:4]:
        print(f"\n=== contra {FINALISTS[rival]}")
        report(results, rival)


def main():
    if sys.argv[1:] == ["prova"]:
        return final()
    first, count, names = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]
    report(measure(names, first, count), names[0])


if __name__ == "__main__":
    main()
