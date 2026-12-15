"""Braço 1R: dinâmica didática, ajuste, e conjunto de teste reservado."""
from dataclasses import dataclass
from itertools import product
from math import cos, pi, radians, sin, sqrt, tanh
import csv
import json
from pathlib import Path
from random import Random
from statistics import mean

DT, STEPS, LIMIT = .01, 220, .6
HERE = Path(__file__).resolve().parent

@dataclass(frozen=True)
class World:
    payload: float = 0
    damping: float = .02
    friction: float = 0
    gain: float = 1
    delay: int = 0
    bias: float = 0
    noise: float = 0
    phase: float = 0
    q0: float = -.12

@dataclass(frozen=True)
class PD:
    kp: float
    kd: float
    ff: float

def target(k):
    return .24 if k < 110 else -.16

def observe(states, k, world):
    q, w = states[max(0,k-world.delay)]
    return q + world.bias + world.noise*sin(.37*k+world.phase), w

def command(ctrl, k, q, w):
    u=ctrl.kp*(target(k)-q)-ctrl.kd*w+.44145*ctrl.ff*cos(q)
    return max(-LIMIT,min(LIMIT,u))

def run(ctrl, world, integrate=None):
    states=[(world.q0,0.)]
    trace=[]
    for k in range(STEPS):
        q,w=states[-1]
        qm,wm=observe(states,k,world)
        u=command(ctrl,k,qm,wm)
        if integrate is None:
            inertia=.009+world.payload*.30**2
            grav=(.44145+world.payload*9.81*.30)*cos(q)
            w_next=w+DT*(world.gain*u-grav-world.damping*w-world.friction*tanh(w/.04))/inertia
            nxt=q+DT*w_next,w_next
        else:
            nxt=integrate(u)
        trace.append((k*DT,q,w,qm,target(k),u))
        states.append(nxt)
    return trace

def metrics(trace):
    errors=[(q-r)*180/pi for _,q,_,_,r,_ in trace]
    return {
        "rmse_deg":sqrt(mean(x*x for x in errors)),
        "late_error_deg":mean(abs(x) for x in errors[-30:]),
        "sat_pct":100*mean(abs(u)>=LIMIT-1e-12 for *_,u in trace),
        "success":int(max(abs(x) for x in errors[-30:]) <= 5),
    }

def worlds(seed,n,kind):
    rng=Random(seed)
    for _ in range(n):
        if kind=="nominal":
            yield World(q0=rng.uniform(-.20,-.05))
        elif kind=="stress":
            yield World(rng.uniform(.13,.16),rng.uniform(.015,.045),rng.uniform(.005,.02),
                        rng.uniform(.75,.84),rng.randint(5,7),
                        rng.uniform(-.025,.025),rng.uniform(.005,.016),
                        rng.uniform(0,2*pi),rng.uniform(-.20,-.05))
        else:
            yield World(rng.uniform(0,.075),rng.uniform(.014,.048),rng.uniform(0,.018),
                        rng.uniform(.88,1.02),rng.randint(0,4),
                        rng.uniform(-.018,.018),rng.uniform(0,.012),
                        rng.uniform(0,2*pi),rng.uniform(-.20,-.05))

def choose(candidates, cases):
    return min(candidates,key=lambda p: mean(metrics(run(p,w))["rmse_deg"] for w in cases))

def read_cases():
    with (HERE/"fixture.csv").open() as f:
        for row in csv.DictReader(f):
            world=World(**{n:(int(row[n]) if n=="delay" else float(row[n])) for n in World.__dataclass_fields__})
            pd=PD(**{n:float(row[n]) for n in PD.__dataclass_fields__})
            yield row["group"],row["case"],row["controller"],world,pd

def eval_cases(integrator=None):
    for group,case,controller,world,pd in read_cases():
        rows=run(pd,world,integrator(world) if integrator else None)
        yield group,case,controller,metrics(rows)

def summary(results):
    out={}
    for group,_,controller,values in results:
        out.setdefault(group,{}).setdefault(controller,[]).append(values)
    def calc(v):
        rmse=sorted(x["rmse_deg"] for x in v)
        from math import ceil
        return {"n":len(v),"rmse_deg":mean(rmse),"p90_deg":rmse[ceil(.9*len(v))-1],
                "late_error_deg":mean(x["late_error_deg"] for x in v),
                "sat_pct":mean(x["sat_pct"] for x in v),"success":sum(x["success"] for x in v)}
    return {g:{c:calc(v) for c,v in group.items()} for g,group in out.items()}

def generate():
    pds=list(PD(*p) for p in product((1,1.7,2.4,3.1,4.0),(.07,.12,.18,.25,.34,.45),(.90,1,1.12,1.25,1.38)))
    # Mesmo objetivo e grid; muda só o conjunto de ajuste.
    controllers={"nominal":choose(pds,list(worlds(1401,16,"nominal"))),
                 "randomizado":choose(pds,list(worlds(1402,48,"varied")))}
    with (HERE/"fixture.csv").open("w",newline="") as f:
        writer=csv.writer(f,lineterminator="\n")
        writer.writerow(["group","case","controller",*World.__dataclass_fields__,*PD.__dataclass_fields__])
        for group,count,seed,kind in [("nominal",24,1411,"nominal"),("reservado",64,1412,"varied"),("stress",24,1413,"stress")]:
            for i,w in enumerate(worlds(seed,count,kind)):
                for name,p in controllers.items():
                    writer.writerow([group,str(i),name,*vars(w).values(),*vars(p).values()])
    print(controllers)

def csv_out():
    import sys
    w=csv.writer(sys.stdout,lineterminator="\n")
    w.writerow(("group","case","controller","rmse_deg","late_error_deg","sat_pct","success"))
    for g,i,c,v in eval_cases():
        w.writerow((g,i,c,*(f"{v[k]:.8f}" for k in ("rmse_deg","late_error_deg","sat_pct")),v["success"]))

if __name__=="__main__":
    import argparse
    p=argparse.ArgumentParser()
    p.add_argument("--gerar",action="store_true")
    p.add_argument("--csv",action="store_true")
    args=p.parse_args()
    if args.gerar:
        generate()
    if args.csv:
        csv_out()
    else:
        print(json.dumps(summary(eval_cases()),indent=2))
