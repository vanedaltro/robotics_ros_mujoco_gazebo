"""Prova final dos cadernos 24 a 27: robôs nunca usados, os mesmos para todos os controles.

python -m sim.imu_exam 24     # grava politicas/prova_24.json
python -m sim.imu_exam 25     # a candidata é a semente 0 da aula lateral; as outras mostram se a aula é confiável
python -m sim.imu_exam 26     # a candidata é a semente 1 da aula das pernas
python -m sim.imu_exam 27     # a candidata é a semente 1 da aula do robô parado

Critério, escrito antes da prova, para cada cena e sempre contra o LQR:
- quedas: teste do sinal nas cenas perdidas por só um dos dois; há diferença se p < 0,05;
- posição: diferença média entre os robôs que ficaram de pé com os dois; há diferença se o intervalo de 95% não
  tem o zero.
"Melhor em tudo" quer dizer: nenhuma diferença a favor do LQR e pelo menos uma a favor da rede.
"""

import json
import sys
from concurrent.futures import ProcessPoolExecutor
from dataclasses import replace
from math import comb

import numpy as np

from .body_bench import controller, episode, evaluate, world
from .body_terrain import HARDEST, crossing, draw_terrain
from .legs import LONG, SHORT
from .rl_train import FOLDER

ROBOTS, PART = 300, 10
LQR = "imu giro+soma 0.03 0.003 0.06"
NAMES = {
    LQR: "LQR", "imu mpc+soma": "MPC", "imu professor": "professor",
    "corpo_imu_seguro_0": "PPO novo", "corpo_imu_ppo_1": "PPO do caderno 23"}
LATERAL = {
    LQR: "LQR", "imu mpc+soma": "MPC", "corpo_imu_ppo_1": "PPO do caderno 23",
    **{f"corpo_imu_lateral_{seed}": f"aula lateral {seed}" for seed in range(3)}}
LEGS = {
    LQR: "LQR", "imu mpc+soma": "MPC", "corpo_imu_ppo_1": "PPO do caderno 23", "corpo_imu_lateral_0": "aula lateral 0",
    **{f"corpo_imu_pernas_{seed}": f"aula das pernas {seed}" for seed in range(3)}}
STANDING = {
    LQR: "LQR", "imu mpc+soma": "MPC", "corpo_imu_pernas_1": "aula das pernas 1",
    **{f"corpo_imu_parado_{seed}": f"aula parado {seed}" for seed in range(3)}}
# caderno: (primeiro robô, controles, cenas em dúvida na validação, que levam o dobro de robôs)
EXAMS = {
    "24": (5_000_000, NAMES, ()), "25": (6_000_000, LATERAL, ("lateral",)),
    "26": (7_000_000, LEGS, ("lateral", "rampa")),
    "27": (8_000_000, STANDING, ("lateral", "rampa", "50% além"))}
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
    book = sys.argv[1]
    first, names, doubtful = EXAMS[book]
    jobs = [(name, scene, first + i) for scene in SCENES for name in names
            for i in range(0, ROBOTS * (1 + (scene in doubtful)), PART)]
    results = {name: {scene: [] for scene in SCENES} for name in names}
    with ProcessPoolExecutor(10) as pool:
        for (name, scene, _), part in zip(jobs, pool.map(run, jobs)):
            results[name][scene] += part
    (FOLDER / f"prova_{book}.json").write_text(json.dumps(results))
    for scene in SCENES:
        print(scene)
        for name, label in names.items():
            c = compare(results[name][scene], results[LQR][scene])
            print(f"  {label:18} {c['quedas']:3d} quedas ({c['so_ele']}:{c['so_outro']}, p={c['p']:.4f})"
                  f"  {c['mm']:5.1f} mm  troca {c['troca']:+.1f} ± {c['margem']:.1f}", flush=True)


if __name__ == "__main__":
    main()
