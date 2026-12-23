"""Prova final do caderno 24: 300 robôs nunca usados por cena, os mesmos para todos os controles.

python -m sim.imu_exam     # grava politicas/prova_24.json

Critério, escrito antes da prova, para cada cena e sempre contra o LQR:
- quedas: teste do sinal nas cenas perdidas por só um dos dois; há diferença se p < 0,05;
- posição: diferença média entre os robôs que ficaram de pé com os dois; há diferença se o intervalo de 95% não
  tem o zero.
"Melhor em tudo" quer dizer: nenhuma diferença a favor do LQR e pelo menos uma a favor da rede.
"""

import json
from concurrent.futures import ProcessPoolExecutor
from dataclasses import replace
from math import comb

import numpy as np

from .body_bench import controller, episode, evaluate, world
from .body_terrain import HARDEST, crossing, draw_terrain
from .legs import LONG, SHORT
from .rl_train import FOLDER

FIRST, ROBOTS, PART = 5_000_000, 300, 10
LQR = "imu giro+soma 0.03 0.003 0.06"
NAMES = {
    LQR: "LQR", "imu mpc+soma": "MPC", "imu professor": "professor",
    "corpo_imu_seguro_0": "PPO novo", "corpo_imu_ppo_1": "PPO do caderno 23"}
SCENES = {
    "rampa": (1.0, "rampa"), "lombada": (1.0, "lombada"), "degrau": (1.0, "queda"), "meia rampa": (1.0, "meia rampa"),
    "lateral": (1.0, "lateral"), "plano": (1.0, None), "50% além": (1.5, None)}


def toughest(seed, amount, kind):
    """Travessia com o terreno sempre no tamanho máximo. Robô, empurrões e pedido continuam sorteados."""
    rng = np.random.default_rng(seed)
    scene = draw_terrain(rng, amount, kind)
    scene = replace(scene, size=float(np.copysign(HARDEST[kind], scene.size)))
    return dict(scene=scene, plan=crossing(*rng.uniform(SHORT, LONG, 2)))


def hardest(name, seeds, amount, kind):
    env, make = world(name, True), controller(name)
    return [episode(env, make, seed, **toughest(seed, amount, kind)) for seed in seeds]


def run(job):
    name, scene, first = job
    amount, kind = SCENES[scene]
    seeds = range(first, first + PART)
    runs = hardest(name, seeds, amount, kind) if kind else evaluate(name, seeds, amount, kind)
    return [(bool(r["fell"]), 1000 * float(np.mean(np.hypot(r["ahead"], r["left"])))) for r in runs]


def sign_test(ours, theirs):
    total = ours + theirs
    return min(1.0, 2 * sum(comb(total, i) for i in range(min(ours, theirs) + 1)) / 2**total)


def compare(ours, theirs):
    """Quedas e posição de um controle contra o outro, robô a robô."""
    (fell, gap), (other_fell, other_gap) = (np.array(runs, float).T for runs in (ours, theirs))
    only, other_only = int(np.sum(fell > other_fell)), int(np.sum(other_fell > fell))
    both = (fell == 0) & (other_fell == 0)
    change = gap[both] - other_gap[both]
    margin = 1.96 * change.std(ddof=1) / np.sqrt(len(change))
    return dict(quedas=int(fell.sum()), so_ele=only, so_outro=other_only, p=sign_test(only, other_only),
                mm=float(gap[fell == 0].mean()), troca=float(change.mean()), margem=float(margin))


def main():
    jobs = [(name, scene, FIRST + i) for scene in SCENES for name in NAMES for i in range(0, ROBOTS, PART)]
    results = {name: {scene: [] for scene in SCENES} for name in NAMES}
    with ProcessPoolExecutor(10) as pool:
        for (name, scene, _), part in zip(jobs, pool.map(run, jobs)):
            results[name][scene] += part
    (FOLDER / "prova_24.json").write_text(json.dumps(results))
    for scene in SCENES:
        print(scene)
        for name, label in NAMES.items():
            c = compare(results[name][scene], results[LQR][scene])
            print(f"  {label:18} {c['quedas']:3d} quedas ({c['so_ele']}:{c['so_outro']}, p={c['p']:.4f})"
                  f"  {c['mm']:5.1f} mm  troca {c['troca']:+.1f} ± {c['margem']:.1f}", flush=True)


if __name__ == "__main__":
    main()
