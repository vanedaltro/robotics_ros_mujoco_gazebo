#include <math.h>
#include <stdio.h>
#include <stdlib.h>

static int scalar(const char *s, double *out) {
    char *end;
    *out = strtod(s, &end);
    return end != s && *end == '\0' && isfinite(*out);
}

int main(int argc, char **argv) {
    const double L = .60, b = .30, r = .05, pi = acos(-1.0);
    double v, d, t;
    if (argc != 4 || !scalar(argv[1], &v) || !scalar(argv[2], &d)
        || !scalar(argv[3], &t) || fabs(d) > pi / 3 || t < 0) {
        fputs("uso: ackermann v delta_rad t (|delta| <= pi/3, t >= 0)\n", stderr);
        return 2;
    }
    const double k = tan(d) / L, w = v * k, f = L * k;
    const double a = 1 - b * k / 2, z = 1 + b * k / 2;
    const double h = w * t / 2, s = v * t * (h == 0 ? 1 : sin(h) / h);
    printf("%.17g,%.17g,%.17g,%.17g,%.17g,%.17g,%.17g,%.17g,%.17g,%.17g,%.17g\n",
           k, w, atan2(f, a), atan2(f, z), v*a/r, v*z/r,
           v*hypot(a,f)/r, v*hypot(z,f)/r, s*cos(h), s*sin(h), 2*h);
}
