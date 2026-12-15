"""MuJoCo sem janela: mesma barra rígida, carga pontual e integração alinhada."""
from pathlib import Path
from xml.etree import ElementTree as ET

import mujoco
from feedforward import CASOS, DT, INITIAL, L, M, simular, resumo


def modelo(carga):
    raiz = ET.fromstring(Path(__file__).with_name("braco.xml").read_text())
    inertial = raiz.find(".//inertial")
    mass = M + carga
    centro = (M * L / 2 + carga * L) / mass
    inercia_pivo = M * L**2 / 3 + carga * L**2
    inercia_centro = inercia_pivo - mass * centro**2
    inertial.attrib.update(
        mass=str(mass), pos=f"{centro} 0 0", diaginertia=f".0001 {inercia_centro} {inercia_centro}"
    )
    return mujoco.MjModel.from_xml_string(ET.tostring(raiz, encoding="unicode"))


if __name__ == "__main__":
    erro_max = 0.
    for caso in CASOS:
        m = modelo(caso.carga)
        assert abs(m.opt.timestep-DT) < 1e-12
        d = mujoco.MjData(m)
        d.qpos[0] = INITIAL
        mujoco.mj_forward(m, d)

        def motor(q, v, torque):
            d.ctrl[0] = torque
            mujoco.mj_step(m, d)
            return float(d.qpos[0]), float(d.qvel[0])

        observada = simular(caso, motor)
        analitica = simular(caso)
        delta = max(abs(a[1]-b[1]) for a,b in zip(observada, analitica))
        erro_max = max(erro_max, delta)
        assert delta < 1e-10
        assert resumo(caso, observada) == resumo(caso, analitica)
        print(resumo(caso, observada))
    print(f"MuJoCo {mujoco.__version__}; erro angular máximo: {erro_max:.3e} rad")
