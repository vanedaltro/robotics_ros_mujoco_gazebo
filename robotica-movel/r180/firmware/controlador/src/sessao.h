// Um ensaio com o simulador: recebe uma mensagem, roda o controlador escolhido e monta a resposta.
#pragma once

#include "classicos.h"
#include "protocolo.h"
#include "rede.h"
#include "seguranca.h"

typedef struct {
    Rede rede;
    uint32_t (*relogio_us)(void);
    Controle controle;
    Classicos classicos;
    Seguranca seguranca;
    bool ativa;
    bool no_meio;   // a primeira leitura do próximo passo já foi usada
    MsgSaida saida; // a última, para repetir se a resposta se perder
} Sessao;

// Devolve o tamanho da resposta em quadro, ou zero se a mensagem não pede resposta.
size_t sessao_atende(Sessao *s, const Mensagem *mensagem, uint8_t quadro[QUADRO_MAX]);
// Desliga se as mensagens pararam. Devolve verdadeiro enquanto os motores devem ficar desligados.
bool sessao_vigia(Sessao *s);
