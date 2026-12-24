"""O que o treino ainda não simula: quanto cada defeito provável do robô real derruba a rede e o LQR.

python -m sim.imu_gaps     # grava politicas/lacunas.json

Os tamanhos são hipóteses, não medidas. O resultado serve para escolher o que medir primeiro.
"""

import json
from concurrent.futures import ProcessPoolExecutor
from dataclasses import replace
from math import pi

import numpy as np

from .body_bench import controller, episode, world
from .body_env import draw_body, draw_plan
from .imu_exam import LQR, sign_test, toughest
from .rl_train import FOLDER, VALIDATION
from .sensor_bench import ref

NETWORK = "corpo_imu_pernas_1"
COUNT = 2 * pi / 617.35  # rad da roda por contagem do encoder
MOTOR = ref["motor"]
BRAKE = MOTOR["stall_Nm_theoretical"] / (MOTOR["no_load_rpm"] * 2 * pi / 60)  # N·m·s/rad
FIRST, ROBOTS, PART = VALIDATION + 4900, 100, 10
SCENES = "plano", "rampa"


class Gaps:
    """Vai na frente de um ambiente e acrescenta os defeitos pedidos em `gaps`."""

    gaps = {}

    def _build(self):
        if "atraso" in self.gaps:
            self.robot = replace(self.robot, delay=self.gaps["atraso"])
        super()._build()
        self.model.dof_damping[self.wheel_dof] += self.gaps.get("freio", 0)
        self.model.dof_frictionloss[self.wheel_dof] = self.gaps.get("atrito seco", 0)

    def _sense(self):
        """O encoder só conta passos inteiros. A posição verdadeira volta logo depois da leitura."""
        if "contagem" not in self.gaps:
            return super()._sense()
        wheels = self.data.qpos[self.legs.wheel].copy()
        self.data.qpos[self.legs.wheel] = np.floor(wheels / self.gaps["contagem"]) * self.gaps["contagem"]
        super()._sense()
        self.data.qpos[self.legs.wheel] = wheels

    def _actuate(self, action):
        super()._actuate(action)
        self.data.ctrl[:2] *= 1 + self.gaps.get("rodas diferentes", 0) * np.array([1, -1])


CASES = {
    "como no treino": {},
    "encoder com 617 contagens por volta": {"contagem": COUNT},
    "atraso de 20 ms": {"atraso": 5},
    "atraso de 28 ms": {"atraso": 7},
    "atrito seco de 2 mN·m por roda": {"atrito seco": 0.002},
    "atrito seco de 5 mN·m por roda": {"atrito seco": 0.005},
    "uma roda 10% mais forte, a outra 10% mais fraca": {"rodas diferentes": 0.10},
    "tensão no lugar de torque, sem compensar a velocidade": {"freio": BRAKE},
}


def flawed(env, gaps):
    """O mesmo ambiente com os defeitos."""
    kind = type(env)
    return type(f"Gaps{kind.__name__}", (Gaps, kind), {"gaps": gaps})()


def trial(env, make, scene, seed):
    """Um ensaio: se caiu e a distância média até o ponto pedido, em mm."""
    rng = np.random.default_rng(seed)
    options = (dict(robot=draw_body(rng), plan=draw_plan(rng, env.duration)) if scene == "plano"
               else toughest(seed, 1.0, scene))
    log = episode(env, make, seed, **options)
    return bool(log["fell"]), 1000 * float(np.mean(np.hypot(log["ahead"], log["left"])))


def run(job):
    name, scene, case, first = job
    env, make = flawed(world(name, scene != "plano"), CASES[case]), controller(name)
    return [trial(env, make, scene, seed) for seed in range(first, first + PART)]


def report(results):
    for case, scenes in results.items():
        print(case)
        for scene, runs in scenes.items():
            for name in (LQR, NETWORK):
                fell, before = (np.array([run[0] for run in results[key][scene][name]])
                                for key in (case, "como no treino"))
                p = sign_test(int(np.sum(fell & ~before)), int(np.sum(before & ~fell)))
                gap = [mm for lost, mm in runs[name] if not lost]
                where = f"{np.mean(gap):5.1f} mm" if gap else "ninguém ficou de pé"
                print(f"  {scene:6} {name[:20]:20} {fell.sum():3d} quedas (p={p:.4f})  {where}", flush=True)


def main():
    jobs = [(name, scene, case, FIRST + i) for case in CASES for scene in SCENES for name in (LQR, NETWORK)
            for i in range(0, ROBOTS, PART)]
    results = {}
    with ProcessPoolExecutor(8) as pool:
        for (name, scene, case, _), part in zip(jobs, pool.map(run, jobs)):
            results.setdefault(case, {}).setdefault(scene, {}).setdefault(name, []).extend(part)
    (FOLDER / "lacunas.json").write_text(json.dumps(results))
    report(results)


if __name__ == "__main__":
    main()
