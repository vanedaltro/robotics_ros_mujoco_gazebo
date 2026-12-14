"""Gabarito, relógio, limites, geometria e checagem opcional no MuJoCo."""
import argparse
import csv
import math
from pathlib import Path
from trajetoria import A,B,PICOS,direto,escala,juntas,reta,tempo_minimo

ROOT=Path(__file__).resolve().parent


def checar(mj=False):
    if mj:
        import mujoco
        model=mujoco.MjModel.from_xml_path(str(ROOT.parent/"01-elos-e-juntas/python/arm.xml"))
        data=mujoco.MjData(model)
    with (ROOT/"perfis.csv").open() as f:
        rows=list(csv.DictReader(f))
    for row in rows:
        got=escala(float(row["t"]),float(row["T"]),row["perfil"])
        assert math.dist(got,[float(row[k]) for k in ("s","ds","dds")])<1e-10,row
    for perfil in PICOS:
        assert math.dist(juntas(0,2,perfil)[0],A)<1e-12
        assert math.dist(juntas(2,2,perfil)[0],B)<1e-12
        for t in (.2,.65,1.33,1.85):
            q,v,acc=juntas(t,2,perfil)
            h=1e-5
            a,va,_=juntas(t-h,2,perfil)
            b,vb,_=juntas(t+h,2,perfil)
            assert math.dist(v,[(y-x)/(2*h) for x,y in zip(a,b)])<1e-8
            assert math.dist(acc,[(y-x)/(2*h) for x,y in zip(va,vb)])<1e-8
    assert math.isclose(tempo_minimo(A,B,"quintico",(math.pi/4,)*2,(2*math.pi/3,)*2),2.5)
    assert math.isclose(math.dist(direto(juntas(1.,2.,"quintico")[0]),
                                  direto(reta(1.,2.,"quintico"))),.30*(1-math.sqrt(3)/2))
    p0,p1=direto(A),direto(B)
    erro=0.
    count=0
    for i in range(101):
        t=2*i/100
        s,_,_=escala(t,2,"quintico")
        alvo=tuple(a+s*(b-a) for a,b in zip(p0,p1))
        qj=juntas(t,2,"quintico")[0]
        qr=reta(t,2,"quintico")
        assert math.dist(direto(qr),alvo)<1e-12
        if mj:
            for q,xy in ((qj,direto(qj)),(qr,alvo)):
                for name,val in zip(("ombro","cotovelo"),q):
                    data.qpos[model.joint(name).qposadr[0]]=val
                mujoco.mj_forward(model,data)
                e=math.dist(data.site("ponta").xpos,(*xy,0))
                assert e<1e-10
                erro=max(erro,e)
                count+=1
    print(f"Python: {len(rows)}/{len(rows)} amostras de escala; derivadas, limites e 101 pontos da reta")
    if mj: print(f"MuJoCo: {count}/{count} poses em dois caminhos; maior erro {erro:.3e} m")


if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--mujoco",action="store_true")
    checar(p.parse_args().mujoco)
