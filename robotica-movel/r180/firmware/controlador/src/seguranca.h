// Quando desligar os motores. Não conhece o controlador: vale para a rede, o LQR e o PID.
//
// O primeiro motivo fica guardado e os motores só voltam com um novo MSG_INICIO. O robô não religa sozinho.
#pragma once

#include "controle.h"

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

enum {
    PARADA_NENHUMA,
    PARADA_TOMBOU, // inclinado além de onde algum controlador já se recuperou
    PARADA_SENSOR, // leitura impossível ou repetida
    PARADA_ATRASO, // as leituras pararam de chegar, ou a conta não cabe no ciclo
};

typedef struct {
    uint32_t parada;
    Leitura ultima;
    int iguais;        // leituras seguidas da IMU idênticas
    int lentas;        // decisões seguidas que passaram do ciclo
    uint32_t visto_us; // quando chegou a última mensagem
} Seguranca;

void seguranca_inicia(Seguranca *s, const Leitura *leitura, uint32_t agora_us);
void seguranca_sente(Seguranca *s, const Leitura *leitura); // a cada leitura, antes do controlador
void seguranca_conta(Seguranca *s, uint32_t gasto_us);      // depois de cada decisão
void seguranca_vigia(Seguranca *s, uint32_t agora_us);      // de tempos em tempos, por outra tarefa

#ifdef __cplusplus
}
#endif
