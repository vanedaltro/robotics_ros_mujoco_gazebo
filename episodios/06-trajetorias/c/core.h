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

static void escala(double t, double T, bool cubic, double out[3]) {
    out[0]=out[1]=out[2]=0;
    if (t<0) return;
    if (t>T) {out[0]=1; return;}
    double u=t/T, v=1-u;
    if (cubic) {
        out[0]=u*u*(3-2*u); out[1]=6*u*v/T; out[2]=(6-12*u)/(T*T);
    } else {
        out[0]=u*u*u*(10+u*(-15+6*u));
        out[1]=30*u*u*v*v/T; out[2]=60*u*v*(1-2*u)/(T*T);
    }
}
static bool check(char **r) {
    bool cubic=!strcmp(r[0],"cubico");
    double t=num(r[1]), T=num(r[2]), a[3];
    if ((!cubic && strcmp(r[0],"quintico")) || T<=0) return false;
    escala(t,T,cubic,a);
    for (int i=0;i<3;++i) if (fabs(a[i]-num(r[i+3]))>1e-10) return false;
    return true;
}

#endif
