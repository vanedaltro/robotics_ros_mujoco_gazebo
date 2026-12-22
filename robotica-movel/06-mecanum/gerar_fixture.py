"""Referência independente: rolamento projetado e regressão 4×3 exata com Fraction."""
from fractions import Fraction as F
import json
from pathlib import Path


def wheel_axes(a, b):
    # Ponto de cada roda e direção efetiva (1, s), sem normalização comum.
    mounts = [(a, b, -1), (a,-b,1), (-a,b,1), (-a,-b,-1)]
    # v_ponto = (vx - yaw*y, vy + yaw*x). Projete em (1, s).
    return [[F(1),F(s), -y+s*x] for x,y,s in mounts]


def projected(rows, r, u):
    return [sum(a*b for a,b in zip(row,u))/r for row in rows]


def estimate(rows, r, rates):
    # (A^T A) u = A^T r ω. Eliminação exata; não copie os sinais do estimador.
    cols = list(zip(*rows))
    aug = [[sum(a*b for a,b in zip(ci,cj)) for cj in cols] +
           [r*sum(a*b for a,b in zip(ci,rates))] for ci in cols]
    for j in range(3):
        div = aug[j][j]
        aug[j] = [x/div for x in aug[j]]
        for i in range(3):
            if i != j:
                factor = aug[i][j]
                aug[i] = [x-factor*y for x,y in zip(aug[i],aug[j])]
    u = [row[-1] for row in aug]
    fit = projected(rows,r,u)
    # Primeira componente do resíduo medido menos ajustado.
    return [*u,rates[0]-fit[0]]


def scale_and_clip(rows,r,cap,u):
    speeds = projected(rows,r,u)
    peak = max(map(abs,speeds))
    s = min(F(1),cap/peak) if peak else F(1)
    uniform = [s*w for w in speeds]
    clip = [min(cap,max(-cap,w)) for w in speeds]
    return [s,*uniform,*clip,*estimate(rows,r,uniform),*estimate(rows,r,clip)]


def generate():
    a,b,r = F(".16"),F(".15"),F(".05")
    specs = [
        ("frente","inverse",".20 0 0"), ("ré","inverse","-.20 0 0"),
        ("esquerda","inverse","0 .20 0"), ("direita","inverse","0 -.20 0"),
        ("giro anti-horário","inverse","0 0 .30"), ("giro horário","inverse","0 0 -.30"),
        ("diagonal","inverse",".20 .20 0"), ("misto","inverse",".20 .10 .30"),
        ("parado","inverse","0 0 0"), ("geometria alternativa","inverse",".12 -.07 .40"),
        ("medidas: frente","forward","4 4 4 4"), ("medidas: esquerda","forward","-4 4 4 -4"),
        ("medidas: giro","forward","-1.86 1.86 -1.86 1.86"),
        ("par oposto sem twist","forward","1 1 -1 -1"),
        ("roda dianteira direita perturbada","forward","4 5 4 4"),
        ("misto compatível","forward",".14 7.86 4.14 3.86"),
        ("limite sem saturar","limit","10 .20 .10 .30"),
        ("limite com saturação","limit","4 .20 .10 .30"),
        ("limite zero em movimento","limit","0 .20 .10 .30"),
        ("limite zero parado","limit","0 0 0 0"),
        ("limite marcha à ré","limit","1 -.10 .03 -.20"),
    ]
    cases = []
    for name,mode,params in specs:
        p = list(map(F,params.split()))
        aa,bb,rr = (F(".12"),F(".18"),F(".08")) if name=="geometria alternativa" else (a,b,r)
        rows = wheel_axes(aa,bb)
        expected = (projected(rows,rr,p) if mode=="inverse" else estimate(rows,rr,p)
                    if mode=="forward" else scale_and_clip(rows,rr,p[0],p[1:]))
        args = [mode,str(float(rr)),str(float(aa+bb)),*params.split()]
        cases.append(dict(name=name,args=args,expected=list(map(float,expected))))
    Path(__file__).with_name("fixture.json").write_text(json.dumps(cases,indent=2,ensure_ascii=False)+"\n")


if __name__ == "__main__":
    generate()
