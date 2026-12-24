"""Quantização da melhor rede com a regra do ESP-DL no ESP32-S3: escala simétrica e passo em potência de 2.

python -m sim.quantize          # erro das ações, menos de 1 minuto
python -m sim.quantize quedas   # robô andando com cada rede, 100 robôs por cena; politicas/quantizacao.json
python -m sim.quantize confirma # a finalista contra a original, 300 robôs novos; politicas/quantizacao_confirma.json

Os passos são potências de 2, então a conta em float64 dá o mesmo resultado da conta em inteiros, menos o detalhe
de como o chip arredonda os empates e aproxima a ELU. Isso só dá para conferir no próprio ESP32.
"""

import json
import sys
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass
from functools import cache

import numpy as np
from stable_baselines3 import PPO

from .body_bench import world
from .imu_exam import compare
from .imu_gaps import NETWORK, trial
from .rl_train import FOLDER, VALIDATION

CALIBRATION = VALIDATION  # robôs já gastos: servem para medir as faixas, não para comparar redes
FIRST, ROBOTS, PART = VALIDATION + 5000, 100, 10
SCENES = "plano", "rampa", "lateral"
SITES = "entrada", "soma 1", "elu 1", "soma 2", "elu 2", "ação"


@dataclass(frozen=True)
class Bits:
    weights: int = 0  # 0 deixa em ponto flutuante
    signals: int = 0
    level: bool = False  # nivela os pesos da entrada antes de arredondar
    last: int = 0  # bits dos pesos da última camada; 0 usa o mesmo das outras


def rounded(x, bits, exponent):
    top = 2 ** (bits - 1)
    step = 2.0**exponent
    return np.clip(np.round(x / step), -top, top - 1) * step


def best_exponent(x, bits):
    """O passo que menos erra. Um passo menor corta os extremos, mas representa melhor o resto."""
    largest = int(np.ceil(np.log2(max(np.abs(x).max(), 1e-9) / (2 ** (bits - 1) - 1))))
    return min(range(largest - 4, largest + 1), key=lambda e: float(np.mean((rounded(x, bits, e) - x) ** 2)))


@cache
def layers(name=NETWORK):
    """Pesos e desvios das três camadas do ator. O crítico não vai para o robô."""
    state = PPO.load(FOLDER / name, device="cpu").policy.state_dict()
    parts = "mlp_extractor.policy_net.0", "mlp_extractor.policy_net.2", "action_net"
    return [(state[f"{p}.weight"].double().numpy(), state[f"{p}.bias"].double().numpy()) for p in parts]


def leveling():
    """Potência de 2 por sinal de entrada. Multiplica o sinal e divide os pesos dele: a rede não muda.

    Sem isso, os poucos sinais com pesos grandes obrigam todos os outros a usar um passo grosso.
    """
    largest = np.abs(layers()[0][0]).max(axis=0)
    return 2.0 ** np.round(np.log2(largest / np.median(largest)))


def forward(x, weights, touch=lambda site, x: x):
    x = touch(SITES[0], np.asarray(x, float))
    for i, (weight, bias) in enumerate(weights):
        x = touch(SITES[2 * i + 1], x @ weight.T + bias)
        if i < 2:
            x = touch(SITES[2 * i + 2], np.where(x > 0, x, np.expm1(np.minimum(x, 0))))
    return x


def signals(observations):
    """O que passa em cada ponto da rede exata, para escolher os passos."""
    seen = {}
    forward(observations, layers(), lambda site, x: seen.setdefault(site, x))
    return seen


class Quantized:
    """Mesma chamada das redes do SB3, com pesos e sinais arredondados."""

    def __init__(self, bits, exponents):
        self.bits, self.exponents = bits, exponents
        (first, bias), *others = layers()
        self.scale = leveling() if bits.level else 1.0
        sizes = bits.weights, bits.weights, bits.last or bits.weights
        exact = [(first / self.scale, bias), *others]
        self.steps = [best_exponent(w, size) if size else None for size, (w, _) in zip(sizes, exact)]
        self.weights = [(rounded(w, size, step) if size else w, b)
                        for size, step, (w, b) in zip(sizes, self.steps, exact)]

    def _signal(self, site, x):
        return rounded(x, self.bits.signals, self.exponents[site]) if self.bits.signals else x

    def act(self, observations):
        return forward(np.asarray(observations, float) * self.scale, self.weights, self._signal)

    def predict(self, observation, deterministic=True):
        return np.clip(self.act(observation), -1, 1), None


def exponents(bits, seen):
    if not bits.signals:
        return {}
    if bits.level:
        seen = {**seen, SITES[0]: seen[SITES[0]] * leveling()}
    return {site: best_exponent(x, bits.signals) for site, x in seen.items()}


CASES = {
    "original": Bits(),
    "pesos 16, sinais 16": Bits(16, 16),
    "pesos 8, sinais 16": Bits(8, 16),
    "pesos 8, sinais 16, nivelada": Bits(8, 16, level=True),
    "pesos 8, sinais 8": Bits(8, 8),
    "pesos 8, sinais 8, nivelada": Bits(8, 8, level=True),
    "pesos 8 (última 16), sinais 16, nivelada": Bits(8, 16, True, 16),
    "pesos 8 (última 16), sinais 8, nivelada": Bits(8, 8, True, 16),
    "pesos 6, sinais 16, nivelada": Bits(6, 16, level=True),
    "pesos 4, sinais 16, nivelada": Bits(4, 16, level=True),
}


FINALIST = "pesos 8 (última 16), sinais 16, nivelada"


def record(job):
    """As entradas que a rede exata viu em um ensaio."""
    scene, seed = job
    exact, seen = Quantized(CASES["original"], {}), []

    class Spy:
        def predict(self, observation, deterministic=True):
            seen.append(observation)
            return exact.predict(observation)

    trial(world(NETWORK, scene != "plano"), lambda env: Spy(), scene, seed)
    return np.array(seen)


def recordings(pool):
    """Metade dos robôs escolhe os passos, a outra metade mede o erro."""
    parts = [list(pool.map(record, [(scene, CALIBRATION + half + i) for scene in SCENES for i in range(10)]))
             for half in (0, 10)]
    return [np.concatenate(part) for part in parts]


def run(job):
    case, steps, scene, first = job
    net, env = Quantized(CASES[case], steps), world(NETWORK, scene != "plano")
    return [trial(env, lambda env: net, scene, seed) for seed in range(first, first + PART)]


def errors(tuning, check):
    exact = np.clip(forward(check, layers()), -1, 1)
    for case, bits in CASES.items():
        net = Quantized(bits, exponents(bits, tuning))
        wrong = np.abs(np.clip(net.act(check), -1, 1) - exact)
        print(f"{case:42} erro médio {np.array2string(100 * wrong.mean(0), precision=2)} %"
              f"  99% {np.array2string(100 * np.quantile(wrong, 0.99, axis=0), precision=1)} %  {net.exponents}")


def falls(pool, tuning, file, cases, scenes, first, robots):
    """Roda só o que ainda não está no arquivo. Apague o arquivo para refazer tudo."""
    path = FOLDER / file
    results = json.loads(path.read_text()) if path.exists() else {}
    jobs = [(case, exponents(CASES[case], tuning), scene, first + i) for case in cases if case not in results
            for scene in scenes for i in range(0, robots, PART)]
    for (case, _, scene, _), part in zip(jobs, pool.map(run, jobs)):
        results.setdefault(case, {}).setdefault(scene, []).extend(part)
    path.write_text(json.dumps(results))
    for case in cases:
        for scene in scenes:
            runs, exact = results[case][scene], results["original"][scene]
            if sum(not lost for lost, _ in runs) < 2:
                print(f"{case:42} {scene:7} quase todos caíram")
                continue
            c = compare(runs, exact)
            print(f"{case:42} {scene:7} {c['quedas']:3d} quedas ({c['so_ele']}:{c['so_outro']}, p={c['p']:.4f})"
                  f"  {c['mm']:5.1f} mm  troca {c['troca']:+.1f} ± {c['margem']:.1f}", flush=True)


def main():
    with ProcessPoolExecutor(5) as pool:
        tuning, check = recordings(pool)
        tuning = signals(tuning)
        if "quedas" in sys.argv:
            falls(pool, tuning, "quantizacao.json", CASES, SCENES, FIRST, ROBOTS)
        elif "confirma" in sys.argv:
            falls(pool, tuning, "quantizacao_confirma.json", ("original", FINALIST), SCENES[1:], FIRST + ROBOTS, 300)
        else:
            errors(tuning, check)


if __name__ == "__main__":
    main()
