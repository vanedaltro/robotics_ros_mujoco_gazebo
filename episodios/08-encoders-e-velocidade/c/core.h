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

static bool speed(int a, int b, double dt, int *delta, double *velocity) {
    const int n=4096;
    if (a<0 || a>=n || b<0 || b>=n || !isfinite(dt) || dt<=0) return false;
    int d=((b-a+n/2)%n+n)%n-n/2;
    if (d==-n/2) return false;
    *delta=d; *velocity=d*360.0/n/dt;
    return true;
}
static bool check(char **r) {
    double a=num(r[2]), b=num(r[4]), v;
    int d;
    bool valid=a>=0 && a<4096 && b>=0 && b<4096 && a==trunc(a) && b==trunc(b)
        && speed((int)a,(int)b,(num(r[3])-num(r[1]))/1000,&d,&v);
    if (!strcmp(r[5],"erro")) return !valid;
    return valid && d==num(r[5]) && fabs(v-num(r[6]))<=1e-9;
}

#endif
