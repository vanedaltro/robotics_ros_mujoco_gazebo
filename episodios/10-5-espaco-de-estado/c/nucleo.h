#ifndef EP105_NUCLEO_H
#define EP105_NUCLEO_H
#include <math.h>
#include <stdio.h>

typedef struct { double q, w; } Estado;
typedef struct { double x, y; } Ponto;

static Estado passo(Estado x, double u) {
    const double dt = .01, inercia = .009, amortecimento = .02;
    const double w = (1 - dt * amortecimento / inercia) * x.w + dt / inercia * u;
    Estado proximo = {x.q + dt * w, w};
    return proximo;
}

static Ponto ponta(double a, double b) {
    Ponto p = {.30 * cos(a) + .20 * cos(a+b), .30 * sin(a) + .20 * sin(a+b)};
    return p;
}

static double erro_jacobiano_mm(double da, double db) {
    const double pi = acos(-1.), a = pi / 6, b = -pi / 3;
    const Ponto p = ponta(a, b), exato = ponta(a+da, b+db);
    const Ponto previsto = {p.x - p.y*da - .20*sin(a+b)*db,
                            p.y + p.x*da + .20*cos(a+b)*db};
    return 1000 * hypot(exato.x-previsto.x, exato.y-previsto.y);
}

static int exemplo(void) {
    const Estado direita = {0, .6}, esquerda = {0, -.6};
    const double para_graus = 180 / acos(-1.);
    printf("%.9f %.9f %.9f %.9f\n", passo(direita, 0).q*para_graus,
           passo(esquerda, 0).q*para_graus,
           erro_jacobiano_mm(.01, -.005), erro_jacobiano_mm(.6, -.3));
    return 0;
}
#endif
