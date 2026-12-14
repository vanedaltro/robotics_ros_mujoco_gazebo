"""Trajetórias de referência. Ângulos em rad, distâncias em m, tempo em s."""
from math import atan2, cos, hypot, isfinite, pi, sin, sqrt

L1, L2 = .30, .20
A, B = (0., pi/2), (pi/3, pi/6)
# Máximos de |ds/du| e |d²s/du²| para 0 <= u <= 1.
PICOS = {"cubico": (1.5, 6.), "quintico": (1.875, 10/sqrt(3))}


def escala(t, T, perfil):
    """Retorna (s, ds/dt, d²s/dt²); fora do intervalo, mantenha a pose."""
    if perfil not in PICOS or not isfinite(T) or T <= 0 or not isfinite(t):
        raise ValueError("perfil inválido ou tempo não finito/positivo")
    if t < 0:
        return 0., 0., 0.
    if t > T:
        return 1., 0., 0.
    u=t/T
    if perfil == "cubico":
        return u*u*(3-2*u), 6*u*(1-u)/T, (6-12*u)/T**2
    return u**3*(10+u*(-15+6*u)), 30*u*u*(1-u)**2/T, 60*u*(1-u)*(1-2*u)/T**2


def direto(q):
    a,b=q
    return L1*cos(a)+L2*cos(a+b), L1*sin(a)+L2*sin(a+b)


def juntas(t, T, perfil, inicio=A, fim=B):
    """(posição, velocidade, aceleração) para segmento no espaço de juntas."""
    s,v,a=escala(t,T,perfil)
    delta=tuple(y-x for x,y in zip(inicio,fim,strict=True))
    return (tuple(x+s*d for x,d in zip(inicio,delta,strict=True)),
            tuple(v*d for d in delta),
            tuple(a*d for d in delta))


def reta(t,T,perfil):
    """IK positiva para a reta específica deste laboratório; sem planejamento global."""
    s,_,_=escala(t,T,perfil)
    p0,p1=direto(A),direto(B)
    x,y=(a+s*(b-a) for a,b in zip(p0,p1,strict=True))
    c=(x*x+y*y-L1*L1-L2*L2)/(2*L1*L2)
    if not -1 < c < 1:
        raise ValueError("ponto fora do interior alcançável neste laboratório")
    sn=sqrt(1-c*c)
    return atan2(y,x)-atan2(L2*sn,L1+L2*c),atan2(sn,c)


def tempo_minimo(inicio,fim,perfil,vmax,amax):
    """Só para segmento de juntas com limites positivos de velocidade/aceleração."""
    pv,pa=PICOS[perfil]
    ts=[0.]
    for a,b,v,acc in zip(inicio,fim,vmax,amax,strict=True):
        if not all(isfinite(z) for z in (a,b,v,acc)) or min(v,acc)<=0:
            raise ValueError("use limites finitos e positivos")
        d=abs(b-a)
        ts.extend((pv*d/v,sqrt(pa*d/acc)))
    return max(ts)  # zero indica que não há movimento a planejar


if __name__=="__main__":
    for perfil in PICOS:
        v,a=PICOS[perfil]
        print(f"{perfil}: pico {v*60/2:.2f} graus/s; {a*60/4:.2f} graus/s²")
    p=direto(juntas(1.,2.,"quintico")[0])
    r=direto(reta(1.,2.,"quintico"))
    print(f"Diferença entre caminhos no meio: {100*hypot(*(a-b for a,b in zip(p,r))):.4f} cm")
    print(f"T mínimo quintico: {tempo_minimo((0,90),(60,30),'quintico',(45,45),(120,120)):.2f} s")
