"""Quatro barras da perna do R180. Uso: python3 quatro_barras.py servo_rad

Saída CSV: canela_rad, biela_rad, x_roda_m, z_roda_m. Origem no eixo do servo, +x para a frente, +z para cima.
"""
import sys
from math import atan2, cos, hypot, sin, sqrt

B, C, D, E = (-0.016, -0.039), (-0.028, -0.039), (-0.025, -0.014), (0.0, -0.081)


def menos(p, q):
    return p[0] - q[0], p[1] - q[1]


def girar(a, p):
    return p[0] * cos(a) + p[1] * sin(a), -p[0] * sin(a) + p[1] * cos(a)


def angulo(antes, depois):
    return atan2(antes[1] * depois[0] - antes[0] * depois[1], antes[0] * depois[0] + antes[1] * depois[1])


def perna(q):
    b = girar(q, B)
    bc, cd = hypot(*menos(C, B)), hypot(*menos(C, D))
    dx, dz = menos(D, b)
    d = hypot(dx, dz)
    ao_longo = (bc**2 - cd**2 + d**2) / (2 * d)
    h2 = bc**2 - ao_longo**2
    if h2 < 0:
        raise ValueError("o laço não fecha")
    h = sqrt(h2)
    # Dos dois encaixes possíveis, este é o que passa pela pose neutra do CAD.
    c = b[0] + (ao_longo * dx - h * dz) / d, b[1] + (ao_longo * dz + h * dx) / d
    canela = angulo(menos(C, B), menos(c, b))
    x, z = girar(canela, menos(E, B))
    return canela, angulo(menos(C, D), menos(c, D)), b[0] + x, b[1] + z


if __name__ == "__main__":
    print(",".join(f"{v:.12f}" for v in perna(float(sys.argv[1]))))
