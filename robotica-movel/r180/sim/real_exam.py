"""Compara controles no robô com defeitos de sim/real_env.py, sempre com os mesmos robôs.

python -m sim.real_exam 1005400 40 "imu giro+soma 0.03 0.003 0.06" corpo_imu_pernas_1   # primeiro robô, quantos, quem
"""

import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from .body_bench import controller, episode
from .body_env import draw_body, draw_plan
from .imu_exam import SCENES, compare, toughest
from .real_env import real_world

PART = 10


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


def measure(names, first, count, workers=8):
    """{controle: {cena: [(caiu, mm)]}}"""
    jobs = [(name, scene, first + i) for scene in SCENES for name in names for i in range(0, count, PART)]
    results = {name: {scene: [] for scene in SCENES} for name in names}
    with ProcessPoolExecutor(workers) as pool:
        for (name, scene, _), part in zip(jobs, pool.map(run, jobs)):
            results[name][scene] += part
    return results


def report(results, rival):
    for scene in SCENES:
        print(scene)
        for name, scenes in results.items():
            c = compare(scenes[scene], results[rival][scene])
            print(f"  {name:34} {c['quedas']:3d} quedas ({c['so_ele']}:{c['so_outro']}, p={c['p']:.4f})"
                  f"  {c['mm']:5.1f} mm  troca {c['troca']:+.1f} ± {c['margem']:.1f}", flush=True)
    for name, scenes in results.items():
        print(f"{name:36} {sum(fell for runs in scenes.values() for fell, _ in runs)} quedas no total")


def main():
    first, count, names = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]
    report(measure(names, first, count), names[0])


if __name__ == "__main__":
    main()
