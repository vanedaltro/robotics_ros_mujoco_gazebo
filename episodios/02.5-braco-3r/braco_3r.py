"""Cinemática direta Rz–Ry–Ry; eixos locais, metros e graus na entrada."""
import math
import sys

H, L1, L2 = 0.10, 0.30, 0.20


def mul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(4))
             for j in range(4)] for i in range(4)]


def pitch_and_link(q, length):
    c, s = math.cos(q), math.sin(q)
    return [[c, 0, -s, length*c], [0, 1, 0, 0],
            [s, 0, c, length*s], [0, 0, 0, 1]]


def transforms(angles):
    yaw, shoulder, elbow = map(math.radians, angles)
    c, s = math.cos(yaw), math.sin(yaw)
    a1 = [[c, -s, 0, 0], [s, c, 0, 0],
          [0, 0, 1, H], [0, 0, 0, 1]]
    return a1, pitch_and_link(shoulder, L1), pitch_and_link(elbow, L2)


def fk(angles):
    a1, a2, a3 = transforms(angles)
    return mul(mul(a1, a2), a3)


def position(t):
    return tuple(t[i][3] for i in range(3))


def origins(angles):
    a1, a2, a3 = transforms(angles)
    t2 = mul(a1, a2)
    return (0, 0, 0), position(a1), position(t2), position(mul(t2, a3))


if __name__ == "__main__":
    if len(sys.argv) != 4:
        raise SystemExit("uso: python braco_3r.py q1 q2 q3")
    for row in fk(tuple(map(float, sys.argv[1:]))):
        print(*(f"{x:.12f}" for x in row))
