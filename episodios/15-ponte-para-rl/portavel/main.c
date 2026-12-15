#include <ctype.h>
#include <math.h>
#include <stdio.h>

int main(void)
{
    const double pi = 3.14159265358979323846;
    char line[512];
    while (fgets(line, sizeof line, stdin)) {
        const char *p = line;
        while (*p && isspace((unsigned char)*p)) ++p;
        if (!*p) continue;
        double q, w, reference, action;
        int prev, step;
        char extra;
        if (sscanf(p, "%lf %lf %lf %lf %d %d %c", &q, &w, &reference,
                   &action, &prev, &step, &extra) != 6) {
            fputs("esperava seis campos\n", stderr);
            return 2;
        }
        double e = q - reference;
        int dwell = fabs(e) <= pi / 90 && fabs(w) <= 0.20 ? prev + 1 : 0;
        int fail = fabs(q) > pi / 3;
        int success = dwell >= 15 && !fail;
        int terminated = success || fail;
        int truncated = step >= 200 && !terminated;
        double r = -(e * e + 0.03 * w * w + 0.04 * action * action)
                   + 2 * success - 2 * fail;
        printf("%.12f %d %d %d %d %d\n", r, dwell, success, fail, terminated, truncated);
    }
    return ferror(stdin) || ferror(stdout);
}
