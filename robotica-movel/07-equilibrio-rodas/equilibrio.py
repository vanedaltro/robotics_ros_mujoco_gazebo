"""Experimento didático; comando de aceleração da base, não torque."""
import math

DT, LIMIT, STEPS = 0.01, 2.0, 500
CASES = ("sem_controle", "pd", "lqr")
AD = ((1., DT, 0., 0.),
      (0., 1., 0., 0.),
      (0., 0., 1.0009811604039902, 0.010003270320802),
      (0., 0., 0.1962641636941349, 1.0009811604039902))
BD = (0.00005, 0.01, -0.00010001635106932748, -0.020006540641603971)
K = (-4.148307177226197, -5.840857851153263, -45.06178999466296,
     -10.110966246156034)
HEADER = "caso,k,t_s,x_m,v_m_s,theta_rad,omega_rad_s,u_m_s2,saturou"

def dot(a, b):
    return sum(ai * bi for ai, bi in zip(a, b))


def perna(q1, q2):
    """Posição da roda relativa ao quadril (m); q1, q2 em radianos."""
    return (0.12 * (math.cos(q1) + math.cos(q1 + q2)),
            0.12 * (math.sin(q1) + math.sin(q1 + q2)))


def sim(caso):
    """Retorna estado antes de cada comando; última linha tem campo u vazio."""
    if caso not in CASES:
        raise ValueError(caso)
    s = (0., 0., 0.05, 0.)
    for k in range(STEPS + 1):
        if k == STEPS or abs(s[2]) >= math.radians(15):
            yield k, *s, None, None
            break
        raw = 18 * s[2] + 3 * s[3] if caso == "pd" else -dot(K, s) if caso == "lqr" else 0.
        u = max(-LIMIT, min(raw, LIMIT))
        yield k, *s, u, int(u != raw)
        s = tuple(dot(row, s) + b * u for row, b in zip(AD, BD))


if __name__ == "__main__":
    print(HEADER)
    for caso in CASES:
        for k, x, v, theta, omega, u, clip in sim(caso):
            cmd = f"{u:.12f},{clip}" if u is not None else ","
            print(f"{caso},{k},{k*DT:.2f},{x:.12f},{v:.12f},{theta:.12f},{omega:.12f},{cmd}")
