"""Audita casos à mão e, opcionalmente, a dinâmica do modelo MuJoCo."""
import argparse
import csv
import math
from pathlib import Path
import xml.etree.ElementTree as ET
from dinamica import referencia, torque

ROOT=Path(__file__).resolve().parent


def checar(mj=False):
    with (ROOT/"casos.csv").open() as f: rows=list(csv.reader(f))[1:]
    for label,*vals in rows:
        q1,q2,u,v,a,b,carga,t1,t2=map(float,vals)
        got=torque(tuple(map(math.radians,(q1,q2))),(u,v),(a,b),carga)
        assert math.dist(got,(t1,t2))<1e-10,(label,got)
    # Mesmo progresso, metade do tempo: componente dinâmico quadruplica.
    lento=torque(*referencia(.5,2))
    rapido=torque(*referencia(.25,1))
    gravidade=torque(referencia(.5,2)[0])
    assert all(abs((v-g)-4*(u-g))<1e-12 for u,v,g in zip(lento,rapido,gravidade))
    print(f"Python: {len(rows)}/{len(rows)} casos de referência")
    if not mj: return
    import mujoco
    inverse_max=forward_max=0.
    count=0
    for carga in (0.,.10):
        root=ET.parse(ROOT/"braco-vertical.xml").getroot()
        if carga==0:
            elo2=root.find("./worldbody/body/body")
            elo2.remove(elo2.find("body[@name='carga']"))
        model=mujoco.MjModel.from_xml_string(ET.tostring(root,encoding="unicode"))
        data=mujoco.MjData(model)
        for i in range(101):
            q,dq,ddq=referencia(i/50)
            data.qpos[:]=q
            data.qvel[:]=dq
            data.qacc[:]=ddq
            mujoco.mj_inverse(model,data)
            tau=torque(q,dq,ddq,carga)
            error=math.dist(tau,data.qfrc_inverse)
            assert error<1e-10,(q,error)
            inverse_max=max(inverse_max,error)
            data.qfrc_applied[:]=tau
            mujoco.mj_forward(model,data)
            error=math.dist(ddq,data.qacc)
            assert error<1e-9,(q,error)
            forward_max=max(forward_max,error)
            count+=1
    print(f"MuJoCo: {count}/{count} amostras, erro máximo em torque {inverse_max:.3e} N·m, em aceleração {forward_max:.3e} rad/s²")


if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--mujoco",action="store_true")
    checar(p.parse_args().mujoco)
