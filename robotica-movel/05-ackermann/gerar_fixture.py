"""Referência geométrica: raios assinados no ICR (não o sinc da solução)."""
import csv
import math
from pathlib import Path

cases = [
    ("reta", .2, 0, 3), ("esquerda30", .2, 30, 3), ("direita30", .2, -30, 3),
    ("re", -.2, 30, 3), ("re_direita", -.2, -30, 3), ("estacionado", 0, 30, 3),
    ("inicio", .2, 30, 0), ("reta_re", -.2, 0, 3), ("limite", .2, 60, 1),
    ("quase_reta", .2, 1e-10, 3), ("curva_suave", .2, 7, 10),
    ("meia_volta", .2, 30, math.pi * .60 / (.2 * math.tan(math.pi / 6))),
]
with Path(__file__).with_name("fixture.csv").open("w", newline="") as f:
    out = csv.writer(f, lineterminator="\n")
    out.writerow("caso,v,delta_rad,t,kappa,w,delta_e,delta_d,omega_te,omega_td,omega_de,omega_dd,x,y,theta".split(","))
    for name, v, deg, t in cases:
        d = math.radians(deg)
        if deg == 0:
            y = [0,0,0,0,*([v/.05]*4),v*t,0,0]
        else:
            # No referencial do carro: ICR a R no eixo traseiro; raio
            # dianteiro vem do triângulo de lados L e |R +/- b/2|.
            R = .60 / math.tan(d)
            A, Z = abs(R - .15), abs(R + .15)
            sign = math.copysign(1, R)
            theta = v*t/R
            y = [1/R,v/R,sign*math.atan(.60/A),sign*math.atan(.60/Z),
                 v*A/abs(R)/.05,v*Z/abs(R)/.05,
                 v*math.hypot(A,.60)/abs(R)/.05,v*math.hypot(Z,.60)/abs(R)/.05,
                 R*math.sin(theta),2*R*math.sin(theta/2)**2,theta]
        out.writerow([name, v, d, t, *[f"{i:.17g}" for i in y]])
