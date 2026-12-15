/* Equações portáveis: o mesmo núcleo é compilado como C11 ou C++17. */
#ifndef EP_GEOMETRIA_H
#define EP_GEOMETRIA_H
#include <math.h>
#include <stdio.h>

static const double rad = 0.017453292519943295;

static int conferir(const double *v) {
    double q1 = v[0]*rad, q2 = v[1]*rad;
    double x = .30*cos(q1) + .20*cos(q1+q2);
    double y = .30*sin(q1) + .20*sin(q1+q2);
    printf("q=(%g, %g) graus; ponta=(%.6f, %.6f) m\n", v[0], v[1], x, y);
    return hypot(x-v[2], y-v[3]) < 1e-9;
}
#endif
