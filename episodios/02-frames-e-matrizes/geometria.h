/* Equações portáveis: o mesmo núcleo é compilado como C11 ou C++17. */
#ifndef EP_GEOMETRIA_H
#define EP_GEOMETRIA_H
#include <math.h>
#include <stdio.h>

static const double rad = 0.017453292519943295;

typedef struct { double a[3][3]; } Mat3;
static Mat3 elo(double q, double l) {
    double c = cos(q), s = sin(q);
    Mat3 m = {{{c,-s,l*c},{s,c,l*s},{0,0,1}}};
    return m;
}
static Mat3 multiplicar(Mat3 a, Mat3 b) {
    Mat3 m = {{{0,0,0},{0,0,0},{0,0,0}}};
    for (int i=0; i<3; ++i)
        for (int j=0; j<3; ++j)
            for (int k=0; k<3; ++k)
                m.a[i][j] += a.a[i][k]*b.a[k][j];
    return m;
}
static int conferir(const double *v) {
    Mat3 t = multiplicar(elo(v[0]*rad,.30), elo(v[1]*rad,.20));
    printf("Última coluna: (%.6f, %.6f, %.0f)\n", t.a[0][2], t.a[1][2], t.a[2][2]);
    return hypot(t.a[0][2]-v[2], t.a[1][2]-v[3]) < 1e-12 && t.a[2][2] == 1;
}
#endif
