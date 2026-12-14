"""IK analítica do braço 2R da série: 30 cm + 20 cm. Metros e radianos."""
import argparse
import math

L1, L2 = .30, .20
EPS = 1e-12  # tolerância na quantidade adimensional cos(q2)


def direta(q1, q2):
    return (L1 * math.cos(q1) + L2 * math.cos(q1 + q2),
            L1 * math.sin(q1) + L2 * math.sin(q1 + q2))


def inversa(x, y, limites=None):
    """Pares (q1, q2) em [-π, π]; limites opcionais nessa mesma convenção.

    Limites: ((q1_min, q1_max), (q2_min, q2_max)), intervalos não circulares.
    Este exemplo aceita ambos os sinais em ±π quando testa as juntas.
    Não modela juntas multivoltas, obstáculos nem orientação da ferramenta.
    """
    if not (math.isfinite(x) and math.isfinite(y)):
        raise ValueError("x e y precisam ser finitos")
    c2 = (x*x + y*y - L1*L1 - L2*L2) / (2*L1*L2)
    if c2 < -1-EPS or c2 > 1+EPS:
        return []
    if abs(1-abs(c2)) <= EPS:
        c2 = math.copysign(1., c2)
    s = math.sqrt(max(0., 1-c2*c2))
    def permitida(q, limites_q):
        inf, sup = limites_q
        return inf <= q <= sup or (abs(q) == math.pi and inf <= -q <= sup)
    solucoes = []
    for s2 in ((s, -s) if s else (0.,)):
        q2 = math.atan2(s2, c2)
        q1 = math.atan2(y, x) - math.atan2(L2*s2, L1+L2*c2)
        q1 = math.atan2(math.sin(q1), math.cos(q1))
        if limites is not None:
            if not all(permitida(q, lim) for q, lim in zip((q1, q2), limites, strict=True)):
                continue
            q1, q2 = (q if lim[0] <= q <= lim[1] else -q
                      for q, lim in zip((q1, q2), limites, strict=True))
        solucoes.append((q1, q2))
    return solucoes


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("x", type=float)
    parser.add_argument("y", type=float)
    args = parser.parse_args()
    ans = inversa(args.x, args.y)
    if not ans:
        print("Alvo fora do alcance geométrico.")
    for q in ans:
        print(f"q1={math.degrees(q[0]):+.4f}°, q2={math.degrees(q[1]):+.4f}° | FK: {direta(*q)} m")
