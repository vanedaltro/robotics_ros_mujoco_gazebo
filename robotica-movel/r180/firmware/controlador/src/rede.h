// A rede quantizada: pesos de 8 bits, sinais de 16 e última camada de 16. Só usa inteiros por dentro.
#pragma once
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

// Pesos das duas camadas grandes, que podem estar na flash ou copiados para a RAM. Cada um leva +128, porque o ESP32
// lê bytes sem sinal mais rápido.
typedef struct {
    const uint8_t *pesos1, *pesos2;
} Rede;

// 296 entradas e 4 ações, de -1 a 1. Usa memória estática: chame de uma tarefa por vez.
void rede_inteira(const Rede *rede, const float *entrada, float *acao);
// O que saiu dos 256 neurônios da primeira (0) ou da segunda camada (1) na última conta.
void rede_neuronios(int camada, float *saida);

#ifdef __cplusplus
}
#endif
