"""Todos os alvos do CSV + gabarito do episódio 3 e limites de junta."""
import argparse
import csv
import math
from pathlib import Path
from inversa import inversa, direta

ROOT = Path(__file__).resolve().parent


def verificar(usar_mujoco):
    if usar_mujoco:
        import mujoco
        model = mujoco.MjModel.from_xml_path(str(ROOT.parent / "01-elos-e-juntas/python/arm.xml"))
        data = mujoco.MjData(model)
    max_err, poses = 0., 0
    with (ROOT / "alvos.csv").open() as f:
        rows = list(csv.DictReader(f))
    for row in rows:
        xy = float(row["x_m"]), float(row["y_m"])
        ans = inversa(*xy)
        assert len(ans) == int(row["solucoes"]), row
        for q in ans:
            assert math.dist(direta(*q), xy) <= 1e-10, (row, q)
            if usar_mujoco:
                for name, angle in zip(("ombro", "cotovelo"), q, strict=True):
                    data.qpos[model.joint(name).qposadr[0]] = angle
                mujoco.mj_forward(model, data)
                err = math.dist(data.site("ponta").xpos, (*xy, 0.))
                assert err <= 1e-10, (row, q, err)
                max_err = max(max_err, err)
                poses += 1
    xy = (.2598076211353316, .35)
    ps = [tuple(map(math.degrees, q)) for q in inversa(*xy)]
    for q, ref in zip(ps, [(30., 60.), (76.826448893, -60.)], strict=True):
        assert math.dist(q, ref) < 1e-8
    assert len(inversa(*xy, ((-math.pi, math.pi), (0, math.pi)))) == 1
    assert inversa(*xy, ((-math.pi, math.pi), (-.1, .1))) == []
    assert inversa(.10, 0, ((-math.pi, math.pi), (-math.pi, 0)))[0][1] == -math.pi
    print(f"Python: {len(rows)} alvos, gabarito e limites")
    if usar_mujoco:
        print(f"MuJoCo: {poses}/{poses} poses, maior erro euclidiano {max_err:.3e} m")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--mujoco", action="store_true")
    verificar(p.parse_args().mujoco)
