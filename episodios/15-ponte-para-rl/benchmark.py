"""PID e MPC são referências determinísticas, não policies aprendidas."""
import csv
import json
from itertools import product
from pathlib import Path
from time import perf_counter_ns
import numpy as np
from ambiente import ArmEnv, Case, DT, LIMIT, new_case

class PID:
    def __init__(self):
        self.integral=0.
    def __call__(self, o):
        q,w,target,_,_=o
        err=target-q
        proposed=self.integral+DT*err
        pd_ff=2.*err-.25*w+.44145*np.cos(q)
        trial=pd_ff+1.5*proposed
        if abs(trial)<=LIMIT or trial*err<0:
            self.integral=proposed
        return float(np.clip((pd_ff+1.5*self.integral)/LIMIT,-1,1))

PLANS=LIMIT*np.array(list(product((-1,-.25,.45,.77,1),repeat=2)))

class MPC:
    def __call__(self, o):
        q0,w0,target,_,_=o
        q=np.full(len(PLANS),q0)
        w=np.full(len(PLANS),w0)
        j=np.zeros(len(PLANS))
        for k in range(16):
            u=PLANS[:,k//8]
            w+=DT*(u-.030*w-.44145*np.cos(q))/.009
            q+=DT*w
            j+=(q-target)**2+.012*w*w+.003*(u/LIMIT)**2
        j+=18*(q-target)**2+.15*w*w
        return float(PLANS[np.argmin(j),0]/LIMIT)

def rollout(case, cls):
    env=ArmEnv()
    o,_=env.reset(options={"case":case})
    ctrl=cls()
    trace=[(0,*o[:2],0.,0.,0.,False)]
    times=[]
    for k in range(1,201):
        start=perf_counter_ns()
        a=ctrl(o)
        times.append((perf_counter_ns()-start)/1e3)
        o,r,term,trunc,info=env.step([a])
        trace.append((k*DT,*o[:2],info["torque"],r,o[3],info["success"]))
        if term or trunc:
            break
    z=np.array(trace[1:])
    return {"status":"sucesso" if info["success"] else "falha" if info["failure"] else "tempo",
            "rmse_deg":float(np.rad2deg(np.sqrt(np.mean((z[:,1]-case.target)**2)))),
            "effort":float(np.sum(z[:,3]**2)*DT), "duration":len(z)*DT,
            "return":float(z[:,4].sum())},times,trace

def cases():
    rng=np.random.default_rng(150615)
    return [new_case(rng) for _ in range(48)]

def run(out=Path(".")):
    # Aquecimento fora da medição; ordem intercalada por caso.
    for cls in (PID,MPC):
        rollout(Case(-.25,0,.15,.02,.03,0),cls)
    rows=[]
    all_times={cls.__name__:[] for cls in (PID,MPC)}
    for i,c in enumerate(cases()):
        for cls in ((PID,MPC) if i%2==0 else (MPC,PID)):
            stats,times,trace=rollout(c,cls)
            name=cls.__name__
            all_times[name].extend(times)
            rows.append({"case":i,"controller":name,**stats})
    with (out/"resultados.csv").open("w") as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    summary={}
    for name in all_times:
        part=[r for r in rows if r["controller"]==name]
        summary[name]={
            st:sum(r["status"]==st for r in part) for st in ("sucesso","falha","tempo")}
        summary[name].update({k:float(np.mean([r[k] for r in part])) for k in
                              ("rmse_deg","effort","duration","return")})
        summary[name]["p95_us"]=float(np.percentile(all_times[name],95))
        summary[name]["n_actions"]=len(all_times[name])
    (out/"resumo.json").write_text(json.dumps(summary,indent=2)+"\n")
    print(json.dumps(summary,indent=2))
if __name__=="__main__":
    run()
