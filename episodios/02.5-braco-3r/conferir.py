"""Independente da implementação matricial: solução trigonométrica e MuJoCo."""
import argparse
from math import cos, isclose, radians, sin
from pathlib import Path
import random
import subprocess
import sys

from braco_3r import fk

HAND_CASES = {
    (0, 0, 0): (.50, 0, .10),
    (90, 0, 90): (0, .30, .30),
    (-90, 90, -90): (0, -.20, .40),
    (180, 0, 180): (-.10, 0, .10),
    (0, 90, 90): (-.20, 0, .40),
}
rng = random.Random(25)
CASES = [*HAND_CASES] + [tuple(rng.uniform(-180,180) for _ in range(3))
                         for _ in range(27)]


def oracle(q):
    a, b, c = map(radians, q)
    r = .30*cos(b) + .20*cos(b+c)
    z = .10+.30*sin(b)+.20*sin(b+c)
    u, v, w, s = cos(a), sin(a), cos(b+c), sin(b+c)
    return [[u*w,-v,-u*s,u*r], [v*w,u,-v*s,v*r], [s,0,w,z], [0,0,0,1]]


def near(a,b):
    assert len(a) == len(b), (a,b)
    assert all(isclose(x,y,abs_tol=1e-10,rel_tol=0) for x,y in zip(a,b)), (a,b)


def flat(t):
    return [v for row in t for v in row]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--mujoco", action="store_true")
    p.add_argument("executables", nargs="*")
    args = p.parse_args()
    for q, expected in HAND_CASES.items():
        near([row[3] for row in oracle(q)[:3]], expected)
    for name in ["Python", *args.executables]:
        for q in CASES:
            if name=="Python":
                actual = flat(fk(q))
            else:
                raw = subprocess.check_output([name, *map(str,q)], text=True)
                actual = list(map(float,raw.split()))
            near(actual,flat(oracle(q)))
        print(f"{name}: {len(CASES)} matrizes 4×4 conferidas")
    if args.mujoco:
        import mujoco
        model = mujoco.MjModel.from_xml_path(str(Path(__file__).with_name("braco_3r.xml")))
        data = mujoco.MjData(model)
        for q in CASES:
            data.qpos[:] = list(map(radians,q))
            mujoco.mj_forward(model,data)
            ref = oracle(q)
            near(data.site("ponta").xpos,[row[3] for row in ref[:3]])
            near(data.site("ponta").xmat,flat([row[:3] for row in ref[:3]]))
        print(f"MuJoCo {mujoco.__version__}: {len(CASES)} poses (posição e rotação) conferidas")


if __name__ == "__main__":
    main()
