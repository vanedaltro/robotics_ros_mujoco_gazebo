#ifndef EP12_NUCLEO_H
#define EP12_NUCLEO_H
#include <errno.h>
#include <limits.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { long long stamp, received; double q, w; } Leitura;
static int inteiro(const char *s, long long *out) {
    char *fim;
    errno = 0;
    *out = strtoll(s, &fim, 10);
    return fim != s && *fim=='\0' && !errno;
}
static int real(const char *s, double *out) {
    char *fim;
    *out = strtod(s, &fim);
    return fim != s && *fim=='\0';
}

static int exemplo(void) {
    Leitura ultima = {0, 0, 0, 0};
    char linha[512];
    /* Fixture de replay: cinco campos simples, sem cabeçalho ou aspas. */
    while (fgets(linha, sizeof linha, stdin)) {
        if (!strchr(linha,'\n') && !feof(stdin)) goto csv_invalido;
        linha[strcspn(linha, "\r\n")] = '\0';
        if (!*linha) continue;
        char *campos[5] = {linha, NULL, NULL, NULL, NULL};
        for (int i=1; i<5; ++i) {
            char *sep = strchr(campos[i-1], ',');
            if (!sep) goto csv_invalido;
            *sep = '\0';
            campos[i] = sep+1;
        }
        if (strchr(campos[4], ',')) goto csv_invalido;

        long long wall, sim;
        if (!inteiro(campos[0], &wall) || !inteiro(campos[1], &sim)) goto csv_invalido;
        const char *aceita = "-";
        if (*campos[2]) {
            Leitura amostra = {0, wall, 0., 0.};
            if (!inteiro(campos[2], &amostra.stamp) ||
                !real(campos[3], &amostra.q) || !real(campos[4], &amostra.w)) goto csv_invalido;
            aceita = "drop";
            if (amostra.stamp > 0 && amostra.stamp <= sim && amostra.stamp > ultima.stamp &&
                isfinite(amostra.q) && isfinite(amostra.w)) {
                ultima = amostra;
                aceita = "ok";
            }
        }

        const char *estado = "tracking";
        double torque = 0;
        if (!ultima.stamp) estado = "waiting";
        else if (sim < ultima.stamp || wall < ultima.received) estado = "clock_reset";
        else if ((unsigned long long)sim-(unsigned long long)ultima.stamp >= 80ULL ||
                 (unsigned long long)wall-(unsigned long long)ultima.received >= 80ULL) estado = "stale";
        else torque = fmax(-.60, fmin(.60, .44145*cos(ultima.q)-2*ultima.q-.25*ultima.w));
        printf("%lld,%s,%s,%.9f\n", wall, aceita, estado, torque);
    }
    return ferror(stdin) ? 1 : 0;
csv_invalido:
    fputs("CSV inválido: esperado wall,sim,stamp,q,w\n", stderr);
    return 1;
}
#endif
