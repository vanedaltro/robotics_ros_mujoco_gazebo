// A rede do R180 em C. Sem Arduino aqui, para o mesmo código rodar e ser testado no computador.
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

void rede_inteira(const Rede *rede, const float *entrada, float *acao);
void rede_real(const float *entrada, float *acao);

#ifdef __cplusplus
}
#endif
