"""A placa dá os mesmos números que o computador? E quanto demora?  python testes/placa.py [fotos] [porta]"""
import subprocess, sys, time
from pathlib import Path

import numpy as np

AQUI = Path(__file__).parent
sys.path.insert(0, str(AQUI.parent))
from esp import FOTO, Placa

n = int(sys.argv[1]) if len(sys.argv) > 1 else 30
prova = AQUI.parent / "dados/prova.bin"
if prova.exists():
    fotos = np.fromfile(prova, np.uint8).reshape(-1, FOTO)[:n]
else:
    fotos = np.random.default_rng(0).integers(0, 256, (n, FOTO), np.uint8)
esperado = np.frombuffer(subprocess.run([AQUI / "conferir"], input=fotos.tobytes(), capture_output=True, check=True).stdout, np.float32).reshape(-1, 240)
p = Placa(*sys.argv[2:3]); print(p.aviso)
t0 = time.time(); r = [p.numeros(f.tobytes()) for f in fotos]; volta = (time.time() - t0) / len(fotos)
us = np.array([t for _, t in r])
print(f"{sum(np.array_equal(a, b) for (a, _), b in zip(r, esperado))} de {len(fotos)} fotos com os 240 números idênticos")
print(f"rede: {us.mean() / 1000:.1f} ms (pior {us.max() / 1000:.1f});  ida e volta: {volta * 1000:.0f} ms, {1 / volta:.1f} fotos por segundo")
