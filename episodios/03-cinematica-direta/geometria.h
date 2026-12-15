/* Equações portáveis: o mesmo núcleo é compilado como C11 ou C++17. */
#ifndef EP_GEOMETRIA_H
#define EP_GEOMETRIA_H
#include <math.h>
#include <stdio.h>

static const double rad = 0.017453292519943295;

typedef struct { double a[4][4]; } Mat4;
static Mat4 dh(double q, double d, double a, double alpha) {
    double c=cos(q), s=sin(q), ca=cos(alpha), sa=sin(alpha);
    Mat4 m = {{{c,-s*ca,s*sa,a*c},{s,c*ca,-c*sa,a*s},{0,sa,ca,d},{0,0,0,1}}};
    return m;
}
static Mat4 multiplicar(Mat4 a, Mat4 b) {
    Mat4 m = {{{0,0,0,0},{0,0,0,0},{0,0,0,0},{0,0,0,0}}};
    for (int i=0; i<4; ++i)
        for (int j=0; j<4; ++j)
            for (int k=0; k<4; ++k)
                m.a[i][j] += a.a[i][k]*b.a[k][j];
    return m;
}
static int conferir(const double *v) {
    Mat4 t = multiplicar(dh(v[0]*rad,0,.30,0), dh(v[1]*rad,0,.20,0));
    printf("x=%.6f y=%.6f z=%.6f m\n", t.a[0][3], t.a[1][3], t.a[2][3]);
    for (int i=0; i<3; ++i)
        if (fabs(t.a[i][3]-v[2+i]) > 1e-10) return 0;
    // Caso espacial: theta=0, alpha=90 graus, d=0,1 m.
    Mat4 espacial = dh(0,.10,.30,90*rad);
    return fabs(espacial.a[2][1]-1) < 1e-12 && fabs(espacial.a[1][2]+1) < 1e-12
        && fabs(espacial.a[2][3]-.10) < 1e-12;
}
#endif
