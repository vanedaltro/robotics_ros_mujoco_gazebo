/* Equações portáveis: o mesmo núcleo é compilado como C11 ou C++17. */
#ifndef EP_GEOMETRIA_H
#define EP_GEOMETRIA_H
#include <math.h>
#include <stdio.h>

static const double rad = 0.017453292519943295;

typedef struct { double x,y; } Vetor;
typedef struct { double a[2][2]; } Mat2;
static Vetor ponta(double q1,double q2) {
    Vetor p={.30*cos(q1)+.20*cos(q1+q2),.30*sin(q1)+.20*sin(q1+q2)};
    return p;
}
static Mat2 jacobiano(double q1,double q2) {
    double s=sin(q1+q2), c=cos(q1+q2);
    Mat2 j={{{-.30*sin(q1)-.20*s,-.20*s},{.30*cos(q1)+.20*c,.20*c}}};
    return j;
}
static Vetor dls(Mat2 j,Vetor v,double lambda) {
    double p=j.a[0][0], q=j.a[0][1], r=j.a[1][0], s=j.a[1][1];
    // Resolve (J Jᵀ + λ² I) w = v e depois aplica Jᵀ w.
    double a=p*p+q*q+lambda*lambda, b=p*r+q*s, d=r*r+s*s+lambda*lambda;
    double det=a*d-b*b, x=(d*v.x-b*v.y)/det, y=(a*v.y-b*v.x)/det;
    Vetor out={p*x+r*y,q*x+s*y};
    return out;
}
static int conferir(const double *v) {
    const double q1=v[0]*rad,q2=v[1]*rad,h=1e-6;
    Mat2 j=jacobiano(q1,q2);
    for (int k=0; k<2; ++k) {
        double dq1=k==0?h:0, dq2=k==1?h:0;
        Vetor p=ponta(q1+dq1,q2+dq2), m=ponta(q1-dq1,q2-dq2);
        if (fabs(j.a[0][k]-(p.x-m.x)/(2*h)) > 1e-8 ||
            fabs(j.a[1][k]-(p.y-m.y)/(2*h)) > 1e-8) return 0;
    }
    Vetor alvo={.02,0.0}, reto=dls(jacobiano(0,0),alvo,.03);
    printf("J=[%.6f %.6f; %.6f %.6f]\n",j.a[0][0],j.a[0][1],j.a[1][0],j.a[1][1]);
    return hypot(reto.x,reto.y) < 1e-12;
}
#endif
