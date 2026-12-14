import csv
from math import cos, sin, radians, hypot, pi
from pathlib import Path
import sys

EP1 = Path(__file__).resolve().parents[1] / "01-elos-e-juntas"

def mm(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]

def elo(q, comprimento):
    c, s = cos(q), sin(q)
    return [[c,-s,comprimento*c],[s,c,comprimento*s],[0,0,1]]

def ponta(q1, q2):
    t = mm(elo(q1, .30), elo(q2, .20))
    return t[0][2], t[1][2]

def main():
    rot = elo(pi/2, 0.)
    desl = elo(0., 2.)
    for a,b,esperado in [(rot,desl,(0,3)),(desl,rot,(2,1))]:
        t = mm(a,b)
        assert hypot(t[0][0]+t[0][2]-esperado[0], t[1][0]+t[1][2]-esperado[1]) < 1e-12
    env = None
    if "--mujoco" in sys.argv:
        sys.path.insert(0, str(EP1 / "python"))
        from lab_mujoco import Braco2R
        env = Braco2R()
        env.reset()
    try:
        with (EP1/"poses.csv").open() as f:
            casos = list(csv.reader(f))[1:]
        assert len(casos) == 5
        for a,b,x,y in casos:
            q = tuple(radians(float(v)) for v in (a,b))
            xy = ponta(*q)
            assert hypot(xy[0]-float(x), xy[1]-float(y)) < 1e-12
            if env:
                ref = env.step(q)[0]
                assert hypot(xy[0]-ref[0], xy[1]-ref[1]) < 1e-12
        print("5 poses e 2 ordens conferidas" + ("; MuJoCo também conferido" if env else ""))
    finally:
        if env:
            env.close()

if __name__ == "__main__":
    main()
