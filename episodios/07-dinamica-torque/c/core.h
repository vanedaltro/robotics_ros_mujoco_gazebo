// Núcleo numérico compartilhado por C17 e C++20.
#ifndef ROBOTICA_CORE_H
#define ROBOTICA_CORE_H
#include <math.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static double num(const char *s) {
    char *end;
    double x=strtod(s,&end);
    if (end==s || *end || !isfinite(x)) {
        fprintf(stderr,"Campo numérico inválido: %s\n",s);
        exit(EXIT_FAILURE);
    }
    return x;
}

static void torque(const double q[2], const double dq[2], const double ddq[2],
                   double p, double out[2]) {
    const double l1=.30,l2=.20,m1=.30,m2=.20,r1=l1/2,r2=l2/2;
    const double i1=m1*l1*l1/12,i2=m2*l2*l2/12;
    double k=m1*r1*r1+i1+(m2+p)*l1*l1, d=m2*r2*r2+i2+p*(l2*l2+.4*.01*.01);
    double h=l1*(m2*r2+p*l2), f=h*sin(q[1]), o=h*cos(q[1]);
    double g2=9.81*(m2*r2+p*l2)*cos(q[0]+q[1]);
    double g1=g2+9.81*(m1*r1+(m2+p)*l1)*cos(q[0]);
    double u=dq[0],v=dq[1];
    out[0]=(k+d+2*o)*ddq[0]+(d+o)*ddq[1]-f*(2*u*v+v*v)+g1;
    out[1]=(d+o)*ddq[0]+d*ddq[1]+f*u*u+g2;
}
static bool check(char **r) {
    double rad=acos(-1.)/180, q[]={num(r[1])*rad,num(r[2])*rad};
    double dq[]={num(r[3]),num(r[4])}, ddq[]={num(r[5]),num(r[6])}, a[2];
    torque(q,dq,ddq,num(r[7]),a);
    return hypot(a[0]-num(r[8]),a[1]-num(r[9]))<=1e-10;
}

#endif
