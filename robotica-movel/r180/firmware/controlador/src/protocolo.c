#include "protocolo.h"

#include <string.h>

enum { MARCA_1 = 0xA5, MARCA_2 = 0x5A, CRC_INICIAL = 0xFFFF };

// Sem espaço entre os campos: o computador lê os mesmos bytes.
_Static_assert(sizeof(MsgInicio) == 108, "MsgInicio mudou de tamanho");
_Static_assert(sizeof(MsgPasso) == 152, "MsgPasso mudou de tamanho");
_Static_assert(sizeof(MsgMeio) == 48, "MsgMeio mudou de tamanho");
_Static_assert(sizeof(MsgSaida) == 64, "MsgSaida mudou de tamanho");

// CRC-16/CCITT-FALSE
uint16_t protocolo_crc(uint16_t crc, uint8_t byte) {
    crc ^= (uint16_t)(byte << 8);
    for (int i = 0; i < 8; i++) crc = (uint16_t)(crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1);
    return crc;
}

// Posições no quadro: 0 e 1 marca, 2 tipo, 3 tamanho, depois o conteúdo e o CRC, byte alto primeiro.
bool protocolo_recebe(Receptor *r, uint8_t byte) {
    Mensagem *m = &r->mensagem;
    int lugar = r->lidos++;
    if (lugar == 0) {
        r->crc = CRC_INICIAL;
        if (byte != MARCA_1) r->lidos = 0;
        return false;
    }
    if (lugar == 1) {
        if (byte != MARCA_2) r->lidos = byte == MARCA_1 ? 1 : 0;
        return false;
    }
    r->crc = protocolo_crc(r->crc, byte); // com o CRC incluído, a conta termina em zero
    if (lugar == 2) {
        m->tipo = byte;
        return false;
    }
    if (lugar == 3) {
        m->tamanho = byte;
        return false;
    }
    if (lugar - 4 < m->tamanho) m->conteudo[lugar - 4] = byte;
    if (r->lidos < m->tamanho + QUADRO_EXTRA) return false;
    r->lidos = 0;
    return r->crc == 0;
}

size_t protocolo_monta(uint8_t quadro[QUADRO_MAX], uint8_t tipo, const void *conteudo, uint8_t tamanho) {
    quadro[0] = MARCA_1;
    quadro[1] = MARCA_2;
    quadro[2] = tipo;
    quadro[3] = tamanho;
    memcpy(quadro + 4, conteudo, tamanho);
    uint16_t crc = CRC_INICIAL;
    for (int i = 2; i < 4 + tamanho; i++) crc = protocolo_crc(crc, quadro[i]);
    quadro[4 + tamanho] = (uint8_t)(crc >> 8);
    quadro[5 + tamanho] = (uint8_t)crc;
    return (size_t)tamanho + QUADRO_EXTRA;
}
