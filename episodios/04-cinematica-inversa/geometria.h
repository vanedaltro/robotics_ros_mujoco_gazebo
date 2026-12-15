/* Equações portáveis: o mesmo núcleo é compilado como C11 ou C++17. */
#ifndef EP_GEOMETRIA_H
#define EP_GEOMETRIA_H
#include <math.h>
#include <stdio.h>

static const double rad = 0.017453292519943295;

static int conferir(const double *v) {
    const double l1=.30, l2=.20, eps=1e-12, x=v[0], y=v[1];
    double c=(x*x+y*y-l1*l1-l2*l2)/(2*l1*l2);
    int n=0;
    if (c >= -1-eps && c <= 1+eps) {
        if (fabs(1-fabs(c)) <= eps) c=copysign(1,c);
        double s=sqrt(fmax(0,1-c*c));
        n=s == 0 ? 1 : 2;
        for (int i=0; i<n; ++i) {
            double si=i ? -s : s;
            double q2=atan2(si,c), q1=atan2(y,x)-atan2(l2*si,l1+l2*c);
            q1=atan2(sin(q1),cos(q1));
            printf("q=(%.6f, %.6f) graus\n",q1/rad,q2/rad);
            double xx=l1*cos(q1)+l2*cos(q1+q2);
            double yy=l1*sin(q1)+l2*sin(q1+q2);
            if (hypot(xx-x,yy-y) > 1e-10) return 0;
        }
    }
    printf("Alvo (%.6f, %.6f) m: %d soluções\n",x,y,n);
    return n == v[2];
}
#endif
