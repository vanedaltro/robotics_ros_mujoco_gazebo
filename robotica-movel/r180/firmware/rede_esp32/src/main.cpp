// Mede quanto tempo o ESP32 leva para decidir com a rede. Nenhum pino é acionado.
#include <Arduino.h>

#include "rede.h"
#include "rede_dados.h"
#include "rede_real.h"
#include "rede_real_dados.h"

static const int REPETICOES = 200;

typedef void (*Decide)(const Rede *, const float *, float *);

static void real(const Rede *, const float *entrada, float *acao) { rede_real(entrada, acao); }

// Tempo por decisão e a maior diferença contra a resposta calculada no computador.
static void mede(const char *nome, Decide decide, const Rede *rede) {
    uint32_t menor = UINT32_MAX, maior = 0;
    uint64_t soma = 0;
    float erro = 0, acao[ACOES];
    for (int i = 0; i < REPETICOES; i++) {
        int k = i % EXEMPLOS;
        uint32_t antes = micros();
        decide(rede, EXEMPLO_ENTRADA + k * ENTRADAS, acao);
        uint32_t tempo = micros() - antes;
        menor = min(menor, tempo);
        maior = max(maior, tempo);
        soma += tempo;
        for (int j = 0; j < ACOES; j++) erro = max(erro, fabsf(acao[j] - EXEMPLO_ACAO[k * ACOES + j]));
    }
    Serial.printf("%-28s media %6lu us  menor %6lu  maior %6lu  diferenca %.5f\n", nome,
                  (unsigned long)(soma / REPETICOES), (unsigned long)menor, (unsigned long)maior, erro);
}

static uint8_t *copia(const uint8_t *pesos, size_t bytes) {
    uint8_t *ram = (uint8_t *)heap_caps_malloc(bytes, MALLOC_CAP_INTERNAL | MALLOC_CAP_8BIT);
    if (ram) memcpy(ram, pesos, bytes);
    return ram;
}

static Rede flash = {PESOS1, PESOS2}, ram;

void setup() {
    Serial.begin(115200);
    delay(500);
    ram = {copia(PESOS1, sizeof PESOS1), copia(PESOS2, sizeof PESOS2)};
}

void loop() {
    Serial.printf("\n%s, %lu MHz, RAM livre %lu bytes\n", ESP.getChipModel(), (unsigned long)ESP.getCpuFreqMHz(),
                  (unsigned long)ESP.getFreeHeap());
    mede("32 bits, na flash", real, nullptr);
    mede("8/16 bits, na flash", rede_inteira, &flash);
    if (ram.pesos1 && ram.pesos2) mede("8/16 bits, na RAM", rede_inteira, &ram);
    else Serial.println("8/16 bits, na RAM: nao coube");
    delay(3000);
}
