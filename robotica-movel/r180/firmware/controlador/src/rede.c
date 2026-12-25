#include "rede.h"

#include <math.h>

#include "rede_dados.h"

#ifdef __XTENSA__
#include <xtensa/config/core-isa.h>
#endif

static int16_t cabe(int32_t x) { return x > 32767 ? 32767 : x < -32768 ? -32768 : (int16_t)x; }

// Troca o passo de 2^de para 2^para, arredondando.
static int32_t troca(int32_t x, int de, int para) {
    int casas = para - de;
    if (casas <= 0) return x * (1 << -casas);
    return (x + (1 << (casas - 1))) >> casas;
}

// A curva dos negativos vem da tabela, com uma reta entre dois pontos.
static int16_t elu(int32_t x, int de, int para) {
    if (x >= 0) return cabe(troca(x, de, para));
    int casas = -de - 5;  // 1/32 em passos de x
    int32_t longe = x + (16 << -de);
    if (longe <= 0) return (int16_t)troca(ELU[0], -15, para);
    int32_t i = longe >> casas, resto = longe & ((1 << casas) - 1);
    return (int16_t)troca(ELU[i] + (((ELU[i + 1] - ELU[i]) * resto) >> casas), -15, para);
}

// Soma de pesos[j] · x[j], com quantos múltiplo de 4 e x alinhado em 4 bytes.
static inline int32_t produto(const uint8_t *pesos, const int16_t *x, int quantos) {
#if defined(XCHAL_HAVE_MAC16) && XCHAL_HAVE_MAC16
    // MAC16: multiplica e soma em uma instrução. Cada leitura fica longe do uso, para o processador não esperar.
    int32_t total, a, b, par, zero = 0, voltas = quantos / 4;
    __asm__ volatile(
        "wsr.acclo %[zero]\n"
        "wsr.acchi %[zero]\n"
        "loopnez %[voltas], 1f\n"
        "l32i %[par], %[x], 0\n"
        "l8ui %[a], %[p], 0\n"
        "l8ui %[b], %[p], 1\n"
        "mula.aa.ll %[a], %[par]\n"
        "mula.aa.lh %[b], %[par]\n"
        "l32i %[par], %[x], 4\n"
        "l8ui %[a], %[p], 2\n"
        "l8ui %[b], %[p], 3\n"
        "mula.aa.ll %[a], %[par]\n"
        "addi %[p], %[p], 4\n"
        "addi %[x], %[x], 8\n"
        "mula.aa.lh %[b], %[par]\n"
        "1:\n"
        "rsr.acclo %[total]\n"
        : [total] "=r"(total), [a] "=&r"(a), [b] "=&r"(b), [par] "=&r"(par), [p] "+r"(pesos), [x] "+r"(x)
        : [zero] "r"(zero), [voltas] "r"(voltas)
        : "memory");
    return total;
#else
    uint32_t total = 0;
    for (int j = 0; j < quantos; j++) total += (uint32_t)(pesos[j] * x[j]);
    return (int32_t)total;
#endif
}

// O resultado cabe em 32 bits: 296 parcelas de no máximo 2^7 · 2^15. Com o +128 a soma pode dar a volta, mas sem sinal
// a volta se cancela quando os 128 saem.
static void camada(const uint8_t *pesos, const int32_t *desvios, const int16_t *x, int entradas, int conta, int soma,
                   int saida, int16_t *y) {
    int32_t sobra = 0;  // o que o +128 dos pesos acrescenta, igual para todos os neurônios
    for (int j = 0; j < entradas; j++) sobra += 128 * x[j];
    for (int i = 0; i < OCULTA; i++, pesos += entradas) {
        uint32_t total = (uint32_t)produto(pesos, x, entradas) - (uint32_t)sobra + (uint32_t)desvios[i];
        y[i] = elu(cabe(troca((int32_t)total, conta, soma)), soma, saida);
    }
}

static float limita(float x) { return x > 1 ? 1 : x < -1 ? -1 : x; }

static int16_t oculta1[OCULTA] __attribute__((aligned(4))), oculta2[OCULTA];

void rede_neuronios(int camada, float *saida) {
    for (int i = 0; i < OCULTA; i++) saida[i] = ldexpf(camada ? oculta2[i] : oculta1[i], camada ? ELU2_PASSO : ELU1_PASSO);
}

void rede_inteira(const Rede *rede, const float *entrada, float *acao) {
    static int16_t x[ENTRADAS] __attribute__((aligned(4)));
    for (int i = 0; i < ENTRADAS; i++) x[i] = cabe((int32_t)lrintf(entrada[i] * ESCALA[i]));
    camada(rede->pesos1, DESVIOS1, x, ENTRADAS, CONTA1_PASSO, SOMA1_PASSO, ELU1_PASSO, oculta1);
    camada(rede->pesos2, DESVIOS2, oculta1, OCULTA, CONTA2_PASSO, SOMA2_PASSO, ELU2_PASSO, oculta2);
    for (int i = 0; i < ACOES; i++) {
        int64_t total = DESVIOS3[i];
        for (int j = 0; j < OCULTA; j++) total += (int32_t)PESOS3[i * OCULTA + j] * oculta2[j];
        acao[i] = limita(ldexpf((float)total, CONTA3_PASSO));
    }
}
