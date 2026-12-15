"""Encoder virtual de volta única: contagem -> incremento -> velocidade."""
from math import floor, isfinite, tau

N = 4096


def encode(q_rad):
    """Quantiza para baixo, em uma revolução; não modela um sensor físico."""
    if not isfinite(q_rad):
        raise ValueError("ângulo não finito")
    return floor((q_rad % tau) * N / tau) % N


def delta(previous, current):
    if not (0 <= previous < N and 0 <= current < N):
        raise ValueError("contagem fora da faixa")
    d = (current - previous + N//2) % N - N//2
    if d == -N//2:
        raise ValueError("meia volta ambígua")
    return d


def speed(a, b):
    """Amostras (tempo em segundos, contagem); devolve graus/s."""
    ta, ca = a
    tb, cb = b
    if not (isfinite(ta) and isfinite(tb) and tb > ta):
        raise ValueError("timestamps precisam crescer")
    return delta(ca, cb) * (360/N) / (tb-ta)


def unwrap(samples):
    items = iter(samples)
    previous = next(items)
    if not 0 <= previous[1] < N:
        raise ValueError("contagem fora da faixa")
    position = previous[1]
    yield previous[0], position
    for current in items:
        speed(previous, current)  # valida também timestamps
        position += delta(previous[1], current[1])
        yield current[0], position
        previous = current
