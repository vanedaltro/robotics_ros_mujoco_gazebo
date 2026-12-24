// O mesmo controlador compilado para o computador. Serve para testar sem placa: veja sim/placa.py.
#include <string.h>
#include <time.h>

#include "src/rede_dados.h"
#include "src/sessao.h"

static uint32_t adianta;

static uint32_t relogio_us(void) {
    struct timespec agora;
    clock_gettime(CLOCK_MONOTONIC, &agora);
    return (uint32_t)(agora.tv_sec * 1000000LL + agora.tv_nsec / 1000) + adianta;
}

static Sessao sessao = {.rede = {PESOS1, PESOS2}, .relogio_us = relogio_us};
static Receptor receptor;

// Recebe os bytes que iriam para a placa e devolve os que ela mandaria de volta.
size_t computador_atende(const uint8_t *bytes, size_t quantos, uint8_t quadro[QUADRO_MAX]) {
    size_t tamanho = 0;
    for (size_t i = 0; i < quantos; i++)
        if (protocolo_recebe(&receptor, bytes[i])) tamanho = sessao_atende(&sessao, &receptor.mensagem, quadro);
    return tamanho;
}

// As 296 entradas da última decisão, para comparar com o Python.
void computador_entrada(float entrada[CONTROLE_ENTRADAS]) { controle_entrada(&sessao.controle, entrada); }

// Como se `us` microssegundos passassem sem mensagem. Devolve se a vigia desligou os motores.
bool computador_silencio(uint32_t us) {
    adianta += us;
    return sessao_vigia(&sessao);
}
