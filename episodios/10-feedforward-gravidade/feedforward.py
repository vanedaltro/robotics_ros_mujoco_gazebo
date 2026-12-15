"""PD com compensação gravitacional e carga na ponta; unidades SI."""
from dataclasses import dataclass
import csv
import math
import sys

L, M, G, B = .30, .30, 9.81, .02
DT, KP, KD, LIMIT = .01, 2., .25, .60
INITIAL, STEPS = -math.pi/6, 800


@dataclass(frozen=True)
class Caso:
    nome: str
    carga: float
    estimada: float | None  # None desativa feedforward; 0 compensa só o braço.


CASOS = (
    Caso("pd_sem_carga", 0., None),
    Caso("ff_sem_carga", 0., 0.),
    Caso("ff_40g_nao_prevista", .040, 0.),
    Caso("ff_40g_modelada", .040, .040),
    Caso("ff_100g_modelada", .100, .100),
)


def gravidade(q, carga):
    """Torque positivo necessário para equilibrar o peso."""
    return G * (M * L / 2 + carga * L) * math.cos(q)


def comando(q, v, estimada, alvo=0.):
    pd = KP * (alvo - q) - KD * v
    ff = 0. if estimada is None else gravidade(q, estimada)
    pedido = pd + ff
    return pd, ff, pedido, max(-LIMIT, min(LIMIT, pedido))


def avancar(q, v, torque, carga):
    j = M * L**2 / 3 + carga * L**2
    v += DT * (torque - gravidade(q, carga) - B * v) / j
    return q + DT * v, v


def simular(caso, motor=None):
    q, v = INITIAL, 0.
    pd, ff, pedido, torque = comando(q, v, caso.estimada)
    # t, posição, velocidade, PD, FF, pedido, aplicado.
    linhas = [(0., q, v, pd, ff, pedido, torque)]
    for k in range(1, STEPS+1):
        q, v = motor(q, v, torque) if motor else avancar(q, v, torque, caso.carga)
        pd, ff, pedido, torque = comando(q, v, caso.estimada)
        linhas.append((k * DT, q, v, pd, ff, pedido, torque))
    return linhas


def resumo(caso, linhas):
    q, v, _, _, u, aplicado = linhas[-1][1:]
    # Normaliza -0.000000 para garantir a mesma representação textual.
    deg = math.degrees(q)
    if abs(deg) < 5e-7:
        deg = 0.
    saturados = sum(abs(r[5]) > LIMIT for r in linhas[:-1])
    return f"{caso.nome} {deg:.6f} {aplicado:.6f} {saturados:d}"


if __name__ == "__main__":
    writer = csv.writer(sys.stdout) if "--csv" in sys.argv else None
    if writer:
        writer.writerow(("caso","t","q","v","pd","ff","pedido","aplicado"))
    for caso in CASOS:
        rows = simular(caso)
        if writer:
            writer.writerows((caso.nome, *row) for row in rows)
        else:
            print(resumo(caso, rows))
