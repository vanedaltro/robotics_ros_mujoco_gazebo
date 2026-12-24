// Mensagens entre o computador e a placa. Os mesmos bytes pela USB e pelo Wi-Fi.
//
//   0xA5 0x5A | tipo | tamanho | conteúdo | CRC-16 do tipo ao fim do conteúdo
//
// Tudo em little-endian, com float de 32 bits. Bytes soltos entre quadros são ignorados.
#pragma once

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#include "controle.h"

#define QUADRO_EXTRA 6 // bytes além do conteúdo
#define QUADRO_MAX (255 + QUADRO_EXTRA)

enum {
    MSG_INICIO = 1, // computador -> placa: começa um ensaio
    MSG_PASSO = 2,  // computador -> placa: duas leituras e o próximo pedido
    MSG_SAIDA = 3,  // placa -> computador: ação e comandos
    MSG_ERRO = 4,   // placa -> computador: passo fora de ordem
};

typedef struct {
    Leitura leitura;
    Pedido pedido;
    float servo;
} MsgInicio;

typedef struct {
    uint32_t passo; // 1, 2, 3... Repetir o mesmo número pede a mesma resposta
    Leitura leituras[2];
    Pedido pedido;
} MsgPasso;

typedef struct {
    uint32_t passo;
    float acao[CONTROLE_ACOES];
    Comando comandos[2]; // para os próximos dois períodos de 4 ms
    uint32_t tempo_us;   // do quadro completo até a resposta pronta
} MsgSaida;

typedef struct {
    uint32_t passo; // o último que a placa aceitou
} MsgErro;

typedef struct {
    uint8_t tipo, tamanho;
    uint8_t conteudo[255];
} Mensagem;

// Remonta quadros a partir de bytes que chegam aos poucos.
typedef struct {
    Mensagem mensagem;
    int lidos;
    uint16_t crc;
} Receptor;

uint16_t protocolo_crc(uint16_t crc, uint8_t byte);
// Verdadeiro quando este byte completa um quadro correto, que fica em r->mensagem.
bool protocolo_recebe(Receptor *r, uint8_t byte);
// Escreve o quadro e devolve quantos bytes ele tem.
size_t protocolo_monta(uint8_t quadro[QUADRO_MAX], uint8_t tipo, const void *conteudo, uint8_t tamanho);
