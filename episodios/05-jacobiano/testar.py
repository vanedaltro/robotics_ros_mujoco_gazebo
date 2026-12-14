"""Diferenças finitas, DLS, IK e (opcionalmente) Jacobiano do MuJoCo."""
import argparse
import csv
from pathlib import Path

import numpy as np
from jacobiano import direta, dls, ik_numerica, jacobiano

ROOT=Path(__file__).resolve().parent


def checar(mj=False):
    if mj:
        import mujoco
        model=mujoco.MjModel.from_xml_path(str(ROOT.parent/"01-elos-e-juntas/python/arm.xml"))
        data=mujoco.MjData(model)
        indices=[int(model.joint(s).dofadr[0]) for s in ("ombro","cotovelo")]
    erro_fd=erro_mj=0.
    with (ROOT/"poses.csv").open() as f:
        rows=list(csv.DictReader(f))
    for row in rows:
        q=np.deg2rad([float(row["q1_graus"]),float(row["q2_graus"])])
        J=jacobiano(q)
        h=1e-6
        fd=np.column_stack([(direta(q+d)-direta(q-d))/(2*h) for d in np.eye(2)*h])
        erro_fd=max(erro_fd,float(np.max(np.abs(J-fd))))
        np.testing.assert_allclose(J,fd,atol=1e-8,rtol=0)
        np.testing.assert_allclose(np.linalg.det(J),.30*.20*np.sin(q[1]),atol=1e-12,rtol=0)
        if mj:
            for name,angle in zip(("ombro","cotovelo"),q):
                data.qpos[model.joint(name).qposadr[0]]=angle
            mujoco.mj_forward(model,data)
            jp,jr=np.zeros((3,model.nv)),np.zeros((3,model.nv))
            mujoco.mj_jacSite(model,data,jp,jr,data.site("ponta").id)
            ref=jp[:2,indices]
            erro_mj=max(erro_mj,float(np.max(np.abs(J-ref))))
            np.testing.assert_allclose(J,ref,atol=1e-10,rtol=0)
    J=jacobiano([0.,0.])
    np.testing.assert_allclose(J[:,0],[0.,.5])
    np.testing.assert_allclose(dls(J,[.02,0.]),[0.,0.],atol=1e-12)
    q,s,n=ik_numerica([.47,0.],[0.,0.])
    assert s=="estagnou" and n==0
    q,s,n=ik_numerica([.47,0.],[0.,.25])
    assert s=="convergiu" and np.linalg.norm(direta(q)-[.47,0.])<=1e-7
    assert ik_numerica([.51,0],[0.,.25])[1]=="fora do alcance"
    print(f"NumPy: {len(rows)} poses, maior erro por célula vs. diferenças finitas: {erro_fd:.3e} m/rad")
    if mj:
        print(f"MuJoCo: {len(rows)}/{len(rows)} Jacobianos, maior erro por célula: {erro_mj:.3e} m/rad")


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--mujoco",action="store_true")
    checar(p.parse_args().mujoco)
