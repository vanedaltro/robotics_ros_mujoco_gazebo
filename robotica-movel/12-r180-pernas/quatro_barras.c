#include <math.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct { double x, z; } Ponto;
static const Ponto B = {-0.016, -0.039}, C = {-0.028, -0.039}, D = {-0.025, -0.014}, E = {0.0, -0.081};

static Ponto menos(Ponto p, Ponto q) { return (Ponto){p.x - q.x, p.z - q.z}; }
static Ponto girar(double a, Ponto p) { return (Ponto){p.x * cos(a) + p.z * sin(a), -p.x * sin(a) + p.z * cos(a)}; }
static double angulo(Ponto a, Ponto d) { return atan2(a.z * d.x - a.x * d.z, a.x * d.x + a.z * d.z); }

int main(int argc, char **argv) {
    if (argc != 2) return 2;
    double q = strtod(argv[1], NULL);
    Ponto b = girar(q, B), bc = menos(C, B), dc = menos(C, D), v = menos(D, b);
    double d = hypot(v.x, v.z);
    double ao_longo = (bc.x * bc.x + bc.z * bc.z - dc.x * dc.x - dc.z * dc.z + d * d) / (2 * d);
    double h2 = bc.x * bc.x + bc.z * bc.z - ao_longo * ao_longo;
    if (h2 < 0) { fprintf(stderr, "o laço não fecha\n"); return 1; }
    double h = sqrt(h2);
    Ponto c = {b.x + (ao_longo * v.x - h * v.z) / d, b.z + (ao_longo * v.z + h * v.x) / d};
    double canela = angulo(bc, menos(c, b));
    Ponto e = girar(canela, menos(E, B));
    printf("%.12f,%.12f,%.12f,%.12f\n", canela, angulo(dc, menos(c, D)), b.x + e.x, b.z + e.z);
    return 0;
}
