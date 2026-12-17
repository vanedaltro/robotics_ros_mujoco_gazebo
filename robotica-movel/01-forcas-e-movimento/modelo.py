from math import expm1

def estado(t, m, r, j, b, te, td):
    """Posição e velocidade, partindo do repouso; torques iguais, SI."""
    massa = m + 2*j/r**2
    a = (te+td)/(r*massa)
    k = b/massa
    if k == 0: return a*t*t/2, a*t
    z = k*t
    # Série local evita cancelar z com 1-exp(-z) para z muito pequeno.
    f = z*z*(0.5-z/6+z*z/24) if z < 1e-4 else z+expm1(-z)
    return a*f/(k*k), -a*expm1(-z)/k

if __name__ == "__main__":
    for m in (1.2, 3.2):
        for b in (0.0, 1.0):
            print("%.9f,%.9f" % estado(1, m, .05, .001, b, .05, .05))
