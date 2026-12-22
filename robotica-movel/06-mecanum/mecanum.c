#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void inverse(double r, double k, const double *v, double *q) {
    double x=v[0], y=v[1], z=k*v[2];
    q[0]=(x-y-z)/r; q[1]=(x+y+z)/r; q[2]=(x+y-z)/r; q[3]=(x-y+z)/r;
}

static void forward(double r, double k, const double *q, double *v) {
    double a=q[0], b=q[1], c=q[2], d=q[3];
    v[0]=r*(a+b+c+d)/4; v[1]=r*(-a+b+c-d)/4;
    v[2]=r*(-a+b-c+d)/(4*k); v[3]=(a+b-c-d)/4;
}

int main(int argc, char **argv) {
    double v[6], out[17];
    int n=4;
    if (argc < 4 || argc > 8) goto bad;
    for (int i=2; i<argc; ++i) {
        char *end;
        v[i-2]=strtod(argv[i], &end);
        if (end == argv[i] || *end || !isfinite(v[i-2])) goto bad;
    }
    double r=v[0], k=v[1];
    if (r <= 0 || k <= 0) goto bad;
    if (argc == 7 && !strcmp(argv[1], "inverse")) inverse(r,k,v+2,out);
    else if (argc == 8 && !strcmp(argv[1], "forward")) forward(r,k,v+2,out);
    else if (argc == 8 && !strcmp(argv[1], "limit") && v[2] >= 0) {
        double q[4], cap=v[2], peak=0;
        inverse(r,k,v+3,q);
        for (int i=0; i<4; ++i) peak=fmax(peak,fabs(q[i]));
        out[0]=peak>cap ? cap/peak : 1;
        for (int i=0; i<4; ++i) {
            out[1+i]=out[0]*q[i]; out[5+i]=fmax(-cap,fmin(cap,q[i]));
        }
        forward(r,k,out+1,out+9); forward(r,k,out+5,out+13);
        n=17;
    } else goto bad;
    for (int i=0;i<n;++i) if (!isfinite(out[i])) goto bad;
    for (int i=0;i<n;++i) printf("%s%.17g",i?",":"",out[i]);
    putchar('\n');
    return 0;
bad:
    fputs("uso: mecanum inverse|forward|limit r k argumentos (valores finitos)\n",stderr);
    return 2;
}
