"""MPC amostrado para um braço de bancada simulado. Não usar em hardware."""
from itertools import product
from math import cos, degrees, radians
from time import perf_counter_ns
import numpy as np

I, DAMP, G, MAX = .009, .02, .44145, .60
DT, TARGET, LIMIT = .01, radians(1.5), radians(2.)
MOVES = np.array([-.30, -.15, -.075, 0., .075, .15])
SCENARIOS = (("sem impulso", 0.), ("impulso positivo", .8), ("impulso negativo", -.8))


def clip(v, l, h):
    return min(max(v, l), h)


def local(q, w, u, h):
    w += h * (u - DAMP*w)/I
    return q + h*w, w


def plant(q, w, u):
    # u é o torque TOTAL depois da compensação e da saturação.
    return local(q, w, u-G*cos(q), DT)


def hand(q=0., w=0.):
    candidates = []
    for a,b in product((-.15,0.,.15,.18), repeat=2):
        if max(abs(G+a),abs(G+b)) > MAX:
            continue
        q1,w1=local(q,w,a,.04)
        q2,w2=local(q1,w1,b,.04)
        if max(abs(q1),abs(q2)) > LIMIT:
            continue
        cost=(degrees(q1)-1.5)**2+(degrees(q2)-1.5)**2+2*(a*a+b*b)+(.04*degrees(w2))**2
        candidates.append((cost,a,b,q1,q2,w2))
    return sorted(candidates)


class MPC:
    def __init__(self):
        # Três blocos de 5 amostras. Simula todas as sequências uma vez no estado zero.
        blocks=np.array(list(product(MOVES, repeat=3)), dtype=float)
        self.u=blocks.repeat(5, axis=1)
        q,w=np.zeros(len(blocks)),np.zeros(len(blocks))
        self.qoffset=np.empty_like(self.u)
        for i in range(self.u.shape[1]):
            q,w=local(q,w,self.u[:,i],DT)
            self.qoffset[:,i]=q
        self.woffset=w
        self.effort=.003*np.sum(self.u**2,axis=1)
        assert np.max(np.abs(self.u+G)) <= MAX
        a=1-DT*DAMP/I
        self.wmap=a**np.arange(1,self.u.shape[1]+1)
        self.qmap=np.cumsum(DT*self.wmap)

    def step(self,q,w):
        positions=self.qoffset+q+w*self.qmap
        feasible=np.all(np.abs(positions)<=LIMIT,axis=1)
        if not feasible.any():
            # PD conservador para o centro; o limite de posição pode ser violado.
            return clip(G-2*q-.25*w,-MAX,MAX), True
        speed=self.woffset+w*self.wmap[-1]
        costs=np.sum((positions-TARGET)**2,axis=1)+self.effort+.025*speed**2
        idx=int(np.argmin(np.where(feasible,costs,np.inf)))
        return G+float(self.u[idx,0]), False


class PID:
    def __init__(self):
        self.i=0.
    def step(self,q,w):
        e=TARGET-q
        base=G+2*e-.25*w
        proposed=self.i+10*e*DT
        total=base+proposed
        if abs(total)<=MAX or (total>MAX and e<0) or (total<-MAX and e>0):
            self.i=proposed
        return clip(base+self.i,-MAX,MAX),False


def rollout(controller, impulse, step=plant, n=100):
    q,w=radians(-1),0.
    rows=[]
    for k in range(n):
        if k==30: w+=impulse
        start=perf_counter_ns()
        torque,fallback=controller.step(q,w)
        elapsed=(perf_counter_ns()-start)/1e6
        q,w=step(q,w,torque)
        rows.append((q,w,torque,fallback,elapsed))
    return np.array(rows)


def metrics(rows):
    x=rows[:,0]; time=rows[:,4]
    return dict(rmse_deg=degrees(float(np.sqrt(np.mean((x-TARGET)**2)))),
        violations=int(np.count_nonzero(np.abs(x)>LIMIT)),
        peak_deg=degrees(float(np.max(np.abs(x)))),
        effort=float(DT*np.sum(rows[:,2]**2)),
        fallback=int(rows[:,3].sum()),
        p50_ms=float(np.percentile(time,50)),p95_ms=float(np.percentile(time,95)),
        max_ms=float(max(time)),over_10ms=int(np.count_nonzero(time>10)))


if __name__ == "__main__":
    a=hand()[0]; b=hand(a[3],.1)[0]
    print(" ".join(f"{v:.9f}" for v in (*a[:3],degrees(a[3]),degrees(a[4]),*b[:3])))
    print("planos viáveis",len(hand()),"custo após nova leitura",b[0])
    for scenario,w in SCENARIOS:
        for ctrl in PID,MPC:
            print(scenario,ctrl.__name__,metrics(rollout(ctrl(),w)))
