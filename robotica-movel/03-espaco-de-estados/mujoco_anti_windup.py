"""Robótica Móvel 03: PI com/sem anti-windup numa bancada MuJoCo de 1 eixo."""
import argparse
import csv
from pathlib import Path

import mujoco as mj

MASS = 2.0    # kg: massa efetiva do modelo reduzido
DRAG = 1.0    # N·s/m
RADIUS = .05  # m: raio usado para converter torque total em força equivalente
LIMIT = .10   # N·m: limite do torque total
KP, KI = .1, .05
DT, CTRL_DT, DURATION, SWITCH = .001, .01, 20., 2.
TARGET, TOL = 1., .02
XML = f"""
<mujoco model="bancada linear">
  <option timestep="{DT}" gravity="0 0 0" integrator="RK4"/>
  <visual><global offwidth="960" offheight="540"/></visual>
  <worldbody>
    <light directional="true" pos="1 -1 4" dir="-.3 .35 -1" diffuse=".9 .9 .9" ambient=".25 .25 .25"/>
    <geom type="plane" size="32 2 .1" rgba=".17 .23 .31 1" contype="0" conaffinity="0"/>
    <geom type="box" pos="12 0 .03" size="13 .035 .03" rgba=".24 .47 .65 1" contype="0" conaffinity="0"/>
    <body name="carro" pos="0 0 .14">
      <joint name="x" type="slide" axis="1 0 0" damping="{DRAG}"/>
      <geom type="box" size=".20 .12 .07" mass="{MASS}" rgba="1 .72 .14 1" contype="0" conaffinity="0"/>
    </body>
  </worldbody>
  <actuator><motor joint="x" gear="{1 / RADIUS}" ctrllimited="true" ctrlrange="{-LIMIT} {LIMIT}"/></actuator>
</mujoco>"""


def simular(m, anti_windup):
    d = mj.MjData(m)
    z, rows = 0., []
    mode = "com_anti_windup" if anti_windup else "sem_anti_windup"
    for n in range(round(DURATION / CTRL_DT)):
        t = n * CTRL_DT
        ref = 3. if t < SWITCH else TARGET
        erro = ref - float(d.qvel[0])
        raw = KP * erro + z
        u = max(-LIMIT, min(LIMIT, raw))
        sat = abs(raw) > LIMIT + 1e-12
        z_antes = z
        # Congela a integral quando o erro empurraria para mais saturação.
        # Se o erro ajuda a sair da saturação, permite descarregar.
        if not anti_windup or raw == u or (raw - u) * erro < 0:
            z += KI * CTRL_DT * erro
        d.ctrl[0] = u
        for _ in range(round(CTRL_DT / DT)):
            mj.mj_step(m, d)
        rows.append(dict(modo=mode, t_inicio_s=t, t_fim_s=(n+1)*CTRL_DT,
                         ref_m_s=ref, x_m=float(d.qpos[0]), v_m_s=float(d.qvel[0]),
                         torque_bruto_Nm=raw, torque_aplicado_Nm=u,
                         integral_antes_Nm=z_antes, integral_depois_Nm=z,
                         saturado=int(sat)))
    return rows, d


def resumir(rows):
    pos_queda = [r for r in rows if r["t_inicio_s"] >= SWITCH]
    fora = [r["t_fim_s"] for r in pos_queda if abs(r["v_m_s"] - TARGET) > TOL]
    if abs(rows[-1]["v_m_s"] - TARGET) > TOL:
        raise RuntimeError("Fim do ensaio antes de acomodar na faixa.")
    volta = round(max(fora) + CTRL_DT - SWITCH, 8) if fora else CTRL_DT
    return dict(v_na_troca=rows[round(SWITCH/CTRL_DT)-1]["v_m_s"],
                integral_na_troca=pos_queda[0]["integral_antes_Nm"],
                saturado_s=sum(r["saturado"] for r in rows)*CTRL_DT,
                pico_apos_troca=max(r["v_m_s"] for r in pos_queda),
                acomodacao_apos_troca_s=volta,
                v_final=rows[-1]["v_m_s"], x_final=rows[-1]["x_m"])


def capturar(model, data, path):
    # A geometria do trilho é ilustrativa; a junta impõe um único eixo.
    from PIL import Image
    mj.mj_forward(model, data)
    camera = mj.MjvCamera()
    camera.lookat[:] = data.body("carro").xpos
    camera.distance, camera.azimuth, camera.elevation = 1.4, 135, -27
    with mj.Renderer(model, height=540, width=960) as renderer:
        renderer.update_scene(data, camera=camera)
        Image.fromarray(renderer.render()).save(path)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--csv", type=Path)
    cli.add_argument("--captura", type=Path, help="PNG da bancada; em Linux headless use MUJOCO_GL=egl")
    args = cli.parse_args()
    m = mj.MjModel.from_xml_string(XML)
    sem, _ = simular(m, False)
    com, d = simular(m, True)
    a, b = resumir(sem), resumir(com)
    assert len(sem) == len(com) == 2000
    assert all(abs(r["torque_aplicado_Nm"]) <= LIMIT for r in sem + com)
    assert abs(a["v_na_troca"] - b["v_na_troca"]) < 1e-8
    assert a["integral_na_troca"] > .1 and b["integral_na_troca"] == 0.
    assert a["saturado_s"] > b["saturado_s"]
    assert a["pico_apos_troca"] > b["pico_apos_troca"]
    assert a["acomodacao_apos_troca_s"] > b["acomodacao_apos_troca_s"]
    print(f"MuJoCo {mj.__version__} | PI: Kp={KP:g}, Ki={KI:g} | torque total ±{LIMIT:.2f} N·m")
    print("Acomodação: tempo após troca em t=2 s, amostras de 10 ms, faixa ±0,02 m/s até t=20 s.")
    for modo, res in (("sem anti-windup", a), ("com anti-windup", b)):
        print(modo + ": " + " | ".join(f"{k}={v:.6f}" for k, v in res.items()))
    if args.csv:
        with args.csv.open("w", newline="", encoding="utf-8") as fp:
            out = csv.DictWriter(fp, fieldnames=list(sem[0]))
            out.writeheader()
            out.writerows(sem + com)
    if args.captura:
        capturar(m, d, args.captura)


if __name__ == "__main__":
    main()
