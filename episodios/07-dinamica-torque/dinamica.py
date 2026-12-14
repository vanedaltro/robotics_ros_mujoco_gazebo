"""Dinâmica inversa de um braço 2R no plano XY vertical. Unidades SI."""
from math import cos, isfinite, pi, sin

L1,L2=.30,.20
M1,M2=.30,.20
R1,R2=L1/2,L2/2
I1,I2=M1*L1**2/12,M2*L2**2/12
RAIO=.01
G=9.81


def termos(q, dq=(0.,0.), carga=.10):
    """M(q), vetor de termos de velocidade e G(q) de compensação."""
    if not isfinite(carga) or carga<0:
        raise ValueError("carga deve ser uma massa finita e não negativa")
    a,b=q
    u,v=dq
    k=M1*R1**2+I1+(M2+carga)*L1**2
    d=M2*R2**2+I2+carga*(L2**2+.4*RAIO**2)
    h=L1*(M2*R2+carga*L2)
    c=h*cos(b)
    f=h*sin(b)
    M=((k+d+2*c,d+c),(d+c,d))
    cv=(-f*(2*u*v+v*v),f*u*u)
    g2=G*(M2*R2+carga*L2)*cos(a+b)
    g1=G*(M1*R1+(M2+carga)*L1)*cos(a)+g2
    return M,cv,(g1,g2)


def torque(q,dq=(0.,0.),ddq=(0.,0.),carga=.10):
    """Torque de atuação ideal, sem contato, atrito ou perdas, em N·m."""
    M,cv,g=termos(q,dq,carga)
    return tuple(row[0]*ddq[0]+row[1]*ddq[1]+c+grav
                 for row,c,grav in zip(M,cv,g,strict=True))


def referencia(t,T=2.):
    """Mesmo segmento quíntico do episódio 6: (0°,90°) → (60°,30°)."""
    if not (isfinite(t) and isfinite(T) and T>0):
        raise ValueError("tempos finitos e duração positiva")
    u=min(1.,max(0.,t/T))
    s=u**3*(10+u*(-15+6*u))
    v=30*u*u*(1-u)**2/T
    a=60*u*(1-u)*(1-2*u)/T**2
    d=pi/3
    return (d*s,pi/2-d*s),(d*v,-d*v),(d*a,-d*a)


if __name__=="__main__":
    for carga in (0.,.10):
        print(f"carga {carga:.2f} kg | horizontal parado: {torque((0.,0.),carga=carga)} N·m")
    for t in (0.,.5,1.,1.5,2.):
        q,dq,ddq=referencia(t)
        print(f"t={t:3.1f} s | gravidade {torque(q)} | requerido {torque(q,dq,ddq)} N·m")
