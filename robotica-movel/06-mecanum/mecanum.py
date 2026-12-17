"""Mecanum X ideal: DE, DD, TE, TD; +x à frente, +y à esquerda, +yaw anti-horário."""
import math
import sys


def inverse(r, k, vx, vy, w):
    """Twist no frame do robô -> velocidades de roda, rad/s."""
    q = k*w
    return ((vx-vy-q)/r, (vx+vy+q)/r, (vx+vy-q)/r, (vx-vy+q)/r)


def forward(r, k, de, dd, te, td):
    """Rodas -> twist de mínimos quadrados + incompatibilidade assinada em rad/s."""
    return (r*(de+dd+te+td)/4, r*(-de+dd+te-td)/4,
            r*(-de+dd-te+td)/(4*k), (de+dd-te-td)/4)


def limit(cap, rates):
    """Retorna fator comum, velocidades escaladas e velocidades cortadas."""
    peak = max(map(abs, rates))
    scale = cap/peak if peak > cap else 1.0
    return scale, tuple(scale*q for q in rates), tuple(max(-cap, min(cap, q)) for q in rates)


def main():
    mode, *args = sys.argv[1:]
    v = tuple(map(float, args))
    if not all(map(math.isfinite, v)) or len(v) < 2 or min(v[:2]) <= 0:
        raise ValueError
    r, k, *a = v
    if mode == "inverse" and len(a) == 3:
        out = inverse(r, k, *a)
    elif mode == "forward" and len(a) == 4:
        out = forward(r, k, *a)
    elif mode == "limit" and len(a) == 4 and a[0] >= 0:
        cap, *twist = a
        s, common, cut = limit(cap, inverse(r, k, *twist))
        out = (s, *common, *cut, *forward(r, k, *common), *forward(r, k, *cut))
    else:
        raise ValueError
    if not all(map(math.isfinite, out)):
        raise ValueError
    print(",".join(format(x, ".17g") for x in out))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, ArithmeticError):
        print("uso: mecanum inverse|forward|limit r k argumentos (valores finitos)", file=sys.stderr)
        sys.exit(2)
