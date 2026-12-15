"""Usa estado verdadeiro do MuJoCo para simular uma interrupção de mensagens."""
from pathlib import Path
import argparse
import csv
from math import degrees
import mujoco

from control import Gate, Sample, NS, torque

PERIOD=10
TOTAL=800
OUTAGE=range(200,450,PERIOD)


def run(mode):
    p=Path(__file__).parent/"gazebo/referencia-mujoco.xml"
    m=mujoco.MjModel.from_xml_path(str(p))
    assert m.opt.timestep == PERIOD / 1000.
    d=mujoco.MjData(m)
    d.qpos[0]=-.18
    gate=Gate()
    xs=[]
    last_u=0.
    for t in range(10,TOTAL+1,PERIOD):
        q,w=float(d.qpos[0]),float(d.qvel[0])
        if mode=="nominal" or t not in OUTAGE:
            gate.accept(Sample(t*NS,t*NS,q,w),t*NS)
            last_u=torque(q,w)
        state,u=gate.command(t*NS,t*NS)
        if mode=="repetir" and state=="stale":
            u=last_u
        xs.append((t, degrees(q), w, state, u))
        d.ctrl[0]=u
        mujoco.mj_step(m,d)
    return xs


def main():
    p=argparse.ArgumentParser()
    p.add_argument("--csv",type=Path)
    args=p.parse_args()
    for mode in ("nominal","watchdog","repetir"):
        trace=run(mode)
        stale=[t for t,q,w,state,u in trace if state=="stale"]
        print(f"{mode}: stale={len(stale)}, primeiro={stale[0] if stale else '-'}, "
              f"q450={next(q for t,q,*_ in trace if t==450):.6f}°, "
              f"torque_270={next(u for t,q,w,s,u in trace if t==270):.9f}")
        if args.csv and mode=="watchdog":
            with args.csv.open("w",newline="") as f:
                out=csv.writer(f);out.writerow(("ms","q_deg","w_rad_s","state","u_nm"));out.writerows(trace)
    print(f"MuJoCo {mujoco.__version__}; 3 cenários de bancada, nenhum tráfego ROS neste ensaio.")


if __name__=="__main__": main()
