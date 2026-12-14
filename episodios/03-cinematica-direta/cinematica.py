"""Cinemática direta 2R. Entradas em radianos e metros; vetores coluna."""
import numpy as np


def dh(theta, d, a, alpha):
    """DH clássico: Rz(theta) @ Tz(d) @ Tx(a) @ Rx(alpha)."""
    c, s = np.cos(theta), np.sin(theta)
    ca, sa = np.cos(alpha), np.sin(alpha)
    return np.array([[c, -s*ca, s*sa, a*c],
                     [s, c*ca, -c*sa, a*s],
                     [0, sa, ca, d],
                     [0, 0, 0, 1]])


def fk(q1, q2, l1=.30, l2=.20):
    return dh(q1, 0, l1, 0) @ dh(q2, 0, l2, 0)


if __name__ == "__main__":
    pose = fk(*np.deg2rad([30, 60]))
    print(np.round(pose, 6))
    print("Ponta (m):", pose[:3, 3])
