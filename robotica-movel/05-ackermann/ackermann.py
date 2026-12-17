"""Cinemática ideal Ackermann. Ângulos em radianos, comprimentos em metros."""
import math
import sys

L, B, RODA = 0.60, 0.30, 0.05


def ackermann(v, delta, t):
    if not all(map(math.isfinite, (v, delta, t))) or abs(delta) > math.pi / 3 or t < 0:
        raise ValueError("use v finito, |delta| <= pi/3 e t >= 0, todos finitos")
    kap = math.tan(delta) / L
    w = v * kap
    # Velocidades longitudinais projetadas nos lados esquerdo e direito.
    ae, ad = 1 - B * kap / 2, 1 + B * kap / 2
    # Os ângulos das duas juntas dianteiras seguem a mesma curvatura.
    de, dd = math.atan2(L * kap, ae), math.atan2(L * kap, ad)
    # Dianteiras percorrem a hipotenusa; traseiras, apenas o cateto longitudinal.
    we, wd = v * ae / RODA, v * ad / RODA
    wfe, wfd = v * math.hypot(ae, L * kap) / RODA, v * math.hypot(ad, L * kap) / RODA
    theta = w * t
    h = theta / 2
    # Forma estável inclusive para curva que tende a reta.
    s = v * t * (math.sin(h) / h if h else 1.0)
    return kap, w, de, dd, we, wd, wfe, wfd, s * math.cos(h), s * math.sin(h), theta


if __name__ == "__main__":
    try:
        v, delta, t = map(float, sys.argv[1:])
        print(*map(lambda x: f"{x:.17g}", ackermann(v, delta, t)), sep=",")
    except (ValueError, OverflowError) as err:
        print(err, file=sys.stderr)
        raise SystemExit(2)
