"""Roda os mesmos controladores dentro da simulação MuJoCo, sem renderizar."""
from pathlib import Path
import argparse
import json
import mujoco
import numpy as np
from mpc import DT, PID, MPC, SCENARIOS, rollout, metrics


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--repeat", type=int, default=20)
    p.add_argument("--json", type=Path)
    args = p.parse_args()
    if args.repeat < 1: p.error("--repeat deve ser positivo")
    m=mujoco.MjModel.from_xml_path(str(Path(__file__).with_name("braco.xml")))
    assert m.opt.timestep==DT
    report=[]
    for name,impulse in SCENARIOS:
        for ctrl in PID,MPC:
            batches=[]
            for _ in range(args.repeat):
                d=mujoco.MjData(m)
                def step(q,w,torque):
                    # Não reseta estado da planta; aplica a alteração externa de
                    # velocidade apenas quando o chamador injeta o impulso.
                    d.qpos[0]=q; d.qvel[0]=w; d.ctrl[0]=torque
                    mujoco.mj_step(m,d)
                    return float(d.qpos[0]),float(d.qvel[0])
                batches.append(rollout(ctrl(),impulse,step))
            reference=rollout(ctrl(),impulse)
            err=float(np.max(np.abs(batches[0][:,0]-reference[:,0])))
            # Controladores discretos podem empatar; estes fixtures coincidiram.
            assert err<1e-9
            out=metrics(batches[0])
            times=np.concatenate([b[:,4] for b in batches])
            out.update(p50_ms=float(np.percentile(times,50)),p95_ms=float(np.percentile(times,95)),
                       max_ms=float(max(times)),over_10ms=int((times>10).sum()))
            row=dict(scenario=name,controller=ctrl.__name__,error_rad=err,decisions=len(times),**out)
            report.append(row)
            print(json.dumps(row,ensure_ascii=False))
    if args.json:
        args.json.write_text(json.dumps({"mujoco":mujoco.__version__,"repeat":args.repeat,"results":report},ensure_ascii=False,indent=2)+"\n")

if __name__=="__main__":
    main()
