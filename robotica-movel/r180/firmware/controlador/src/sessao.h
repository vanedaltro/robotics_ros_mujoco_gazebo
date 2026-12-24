// Um ensaio com o simulador: recebe uma mensagem, roda o controlador e monta a resposta.
#pragma once

#include "protocolo.h"
#include "rede.h"

typedef struct {
    Rede rede;
    uint32_t (*relogio_us)(void);
    Controle controle;
    bool ativa;
    MsgSaida saida; // a última, para repetir se a resposta se perder
} Sessao;

// Devolve o tamanho da resposta em quadro, ou zero se a mensagem não pede resposta.
size_t sessao_atende(Sessao *s, const Mensagem *mensagem, uint8_t quadro[QUADRO_MAX]);
