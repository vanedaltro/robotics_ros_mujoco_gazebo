#include "rede_real.h"

#include <math.h>

#include "rede_dados.h"
#include "rede_real_dados.h"

static float limita(float x) { return x > 1 ? 1 : x < -1 ? -1 : x; }

static void camada_real(const float *pesos, const float *desvios, const float *x, int entradas, int saidas, float *y) {
    for (int i = 0; i < saidas; i++) {
        float total = desvios[i];
        for (int j = 0; j < entradas; j++) total += *pesos++ * x[j];
        y[i] = total;
    }
}

void rede_real(const float *entrada, float *acao) {
    static float a[OCULTA], b[OCULTA];
    camada_real(REAIS1, DESVIOS_REAIS1, entrada, ENTRADAS, OCULTA, a);
    for (int i = 0; i < OCULTA; i++) a[i] = a[i] > 0 ? a[i] : expm1f(a[i]);
    camada_real(REAIS2, DESVIOS_REAIS2, a, OCULTA, OCULTA, b);
    for (int i = 0; i < OCULTA; i++) b[i] = b[i] > 0 ? b[i] : expm1f(b[i]);
    camada_real(REAIS3, DESVIOS_REAIS3, b, OCULTA, ACOES, acao);
    for (int i = 0; i < ACOES; i++) acao[i] = limita(acao[i]);
}
