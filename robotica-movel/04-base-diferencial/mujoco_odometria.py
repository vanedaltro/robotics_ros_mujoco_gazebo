"""Robótica Móvel 04: comando, odometria das rodas e pose mundial no MuJoCo."""
import argparse
import csv
import math
import sys
from pathlib import Path

import mujoco as mj
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "simuladores"))
from mujoco_diferencial import XML

CASOS = {
    # rad/s: esquerda, direita; s: duração nominal
    "reta": (2., 2., 3.),
    "giro": (-3., 3., math.pi / 2),
    "curva": (2., 4., 3 * math.pi / 2),
}


def integrar(pose, d_esq, d_dir, bitola):
    """Movimento com twist constante dentro de um passo de amostragem."""
    x, y, yaw = pose
    ds = (d_dir + d_esq) / 2
    d_yaw = (d_dir - d_esq) / bitola
    meio = d_yaw / 2
    fator = math.sin(meio) / meio if abs(meio) > 1e-9 else 1.
    return (x + ds * fator * math.cos(yaw + meio),
            y + ds * fator * math.sin(yaw + meio), yaw + d_yaw)


def parametros(m):
    # As duas dobradiças têm +y como eixo; um giro positivo de uma roda
    # com contato em -z desloca seu centro para +x no limite sem escorregar.
    assert tuple(m.joint("left").axis) == (0., 1., 0.)
    assert tuple(m.joint("right").axis) == (0., 1., 0.)
    b = m.body("left").pos[1] - m.body("right").pos[1]
    r, r2 = [m.geom(int(m.body(lado).geomadr[0])).size[0] for lado in ("left", "right")]
    assert math.isclose(r, r2)
    assert math.isclose(r, .05) and math.isclose(b, .30)
    return r, b


def pose_mundial(d):
    matriz = d.body("base").xmat.reshape(3, 3)
    x, y, _ = d.body("base").xpos
    return float(x), float(y), math.atan2(matriz[1, 0], matriz[0, 0])


def angulos(d):
    return [float(d.joint(n).qpos[0]) for n in ("left", "right")]


def wrap(ang):
    return math.atan2(math.sin(ang), math.cos(ang))


def simular(m, caso, especificacao):
    r, b = parametros(m)
    w_esq, w_dir, segundos = especificacao
    dt = m.opt.timestep
    d = mj.MjData(m)
    for _ in range(round(.5 / dt)):
        mj.mj_step(m, d)
    mj.mj_forward(m, d)
    x0, y0, yaw0 = pose_mundial(d)
    prev = yaw0
    c, s = math.cos(yaw0), math.sin(yaw0)
    q0 = q_prev = angulos(d)
    cmd = odo = (0., 0., 0.)
    world_yaw = 0.
    d.ctrl[:] = [w_esq, w_dir]
    rows = []
    for n in range(round(segundos / dt) + 1):
        if n:
            mj.mj_step(m, d)
            # qpos é atualizado pela integração; atualize xpos/xmat para
            # comparar as duas leituras exatamente no mesmo instante.
            mj.mj_forward(m, d)
        q = angulos(d)
        x, y, yaw = pose_mundial(d)
        cmd = integrar(cmd, r * w_esq * dt, r * w_dir * dt, b) if n else cmd
        odo = integrar(odo, *(r * (a - p) for a, p in zip(q, q_prev)), b)
        world_yaw += wrap(yaw - prev)
        world = (c*(x-x0) + s*(y-y0), -s*(x-x0) + c*(y-y0), world_yaw)
        row = dict(caso=caso, t_s=n*dt, comando_esq_rad_s=w_esq,
                   comando_dir_rad_s=w_dir, angulo_esq_rad=q[0]-q0[0],
                   angulo_dir_rad=q[1]-q0[1])
        for nome, pose in (("comando", cmd), ("odometria", odo), ("mundo", world)):
            row.update(zip((f"{nome}_x_m", f"{nome}_y_m", f"{nome}_yaw_graus"),
                           (*pose[:2], math.degrees(pose[2]))))
        rows.append(row)
        q_prev, prev = q, yaw
    return rows, d


def validar(rows):
    a, b, c = (rows[k][-1] for k in CASOS)
    assert a["angulo_esq_rad"] > 0 and a["angulo_dir_rad"] > 0
    assert b["angulo_esq_rad"] < 0 < b["angulo_dir_rad"]
    assert 0 < c["angulo_esq_rad"] < c["angulo_dir_rad"]
    assert abs(a["comando_x_m"] - .30) < 1e-9 and abs(a["mundo_yaw_graus"]) < .01
    assert abs(b["comando_yaw_graus"] - 90.) < .02 and b["mundo_yaw_graus"] > 80.
    assert abs(c["comando_x_m"] - .45) < .0001
    assert abs(c["comando_y_m"] - .45) < .0001
    assert abs(c["comando_yaw_graus"] - 90.) < .02
    assert abs(c["mundo_x_m"] - .45) < .08 and c["mundo_yaw_graus"] > 80.
    assert all(math.isfinite(v) for rs in rows.values() for linha in rs
               for k, v in linha.items() if k != "caso")


def capturar(model, data, path):
    from PIL import Image

    camera = mj.MjvCamera()
    camera.lookat[:] = data.body("base").xpos
    camera.distance, camera.azimuth, camera.elevation = 1., 126, -37
    with mj.Renderer(model, height=480, width=640) as renderer:
        renderer.update_scene(data, camera=camera)
        Image.fromarray(renderer.render()).save(path)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--csv", type=Path, help="amostras a cada 10 ms e no fim, por caso")
    p.add_argument("--captura", type=Path, help="PNG do caso curva no fim; Linux headless MUJOCO_GL=egl")
    args = p.parse_args()
    m = mj.MjModel.from_xml_string(XML)
    dados = {}
    for nome, spec in CASOS.items():
        dados[nome], d = simular(m, nome, spec)
    validar(dados)
    print(f"MuJoCo {mj.__version__} | raio=0.05 m | bitola=0.30 m | dt=0.001 s")
    for nome, rs in dados.items():
        r = rs[-1]
        print(f"{nome} | t={r['t_s']:.3f} s | Δjunta esquerda={r['angulo_esq_rad']:.4f} rad; direita={r['angulo_dir_rad']:.4f} rad")
        for k in ("comando", "odometria", "mundo"):
            print(f"  {k:9}: x={r[k+'_x_m']:+.5f} m y={r[k+'_y_m']:+.5f} m θ={r[k+'_yaw_graus']:+.4f}°")
        for estimativa, referencia in (("odometria", "comando"), ("mundo", "odometria")):
            dx = r[estimativa+"_x_m"] - r[referencia+"_x_m"]
            dy = r[estimativa+"_y_m"] - r[referencia+"_y_m"]
            da = r[estimativa+"_yaw_graus"] - r[referencia+"_yaw_graus"]
            print(f"  {estimativa} − {referencia}: distância={math.hypot(dx,dy):.5f} m; Δθ={da:+.4f}°")
    if args.csv:
        linhas = [r for rs in dados.values() for i,r in enumerate(rs)
                  if i % 10 == 0 or i == len(rs) - 1]
        with args.csv.open("w", newline="", encoding="utf-8") as fp:
            w = csv.DictWriter(fp, fieldnames=list(linhas[0]))
            w.writeheader()
            w.writerows([{k: f"{v:.8f}" if isinstance(v, float) else v for k,v in row.items()} for row in linhas])
    if args.captura:
        capturar(m, d, args.captura)


if __name__ == "__main__":
    main()
