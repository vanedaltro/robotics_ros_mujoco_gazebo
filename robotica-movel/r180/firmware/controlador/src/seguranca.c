#include "seguranca.h"

#include <math.h>
#include <stddef.h>
#include <string.h>

#include "controle_dados.h"

static const float CORTE = 5 * GRAUS_6;    // 30°. Nos ensaios, ninguém voltou de mais de 28,4°
static const float GIRO_LIMITE = 34.9f;    // rad/s, o fim da escala da IMU: 2.000°/s
static const float ACELERA_LIMITE = 157;   // m/s², o fim da escala: 16 g
static const float RODA_SALTO = 2;         // rad entre duas leituras. Sem carga, o motor real anda 0,25, e o do simulador já andou 1,1
static const int IGUAIS_MAX = 8;           // 32 ms. O ruído da IMU nunca repete os nove números
static const int LENTAS_MAX = 3;
static const uint32_t CICLO_US = 8000;
// Com o simulador, que pode demorar a mandar o próximo passo. No robô de verdade deve ser perto de dois ciclos.
static const uint32_t SILENCIO_US = 500000;

static void para(Seguranca *s, uint32_t motivo) {
    if (s->parada == PARADA_NENHUMA) s->parada = motivo;
}

static bool dentro(float valor, float limite) { return isfinite(valor) && fabsf(valor) <= limite; }

static bool possivel(const Leitura *l) {
    const float angulos[] = {l->inclinacao, l->rolagem}, giros[] = {l->giro, l->giro_rolagem, l->giro_rumo};
    bool sim = isfinite(l->rumo) && isfinite(l->rodas[0]) && isfinite(l->rodas[1]);
    for (int i = 0; i < 2; i++) sim &= dentro(angulos[i], 3.2f);
    for (int i = 0; i < 3; i++) sim &= dentro(giros[i], GIRO_LIMITE) && dentro(l->aceleracao[i], ACELERA_LIMITE);
    return sim;
}

static bool mesma_imu(const Leitura *a, const Leitura *b) { return memcmp(a, b, offsetof(Leitura, rodas)) == 0; }

static void confere(Seguranca *s, const Leitura *l) {
    if (!possivel(l)) para(s, PARADA_SENSOR);
    else if (fabsf(l->inclinacao - EQUILIBRIO) > CORTE || fabsf(l->rolagem) > CORTE) para(s, PARADA_TOMBOU);
}

void seguranca_inicia(Seguranca *s, const Leitura *leitura, uint32_t agora_us) {
    *s = (Seguranca){.ultima = *leitura, .visto_us = agora_us};
    confere(s, leitura); // caído ou sem sensor, nem começa
}

void seguranca_sente(Seguranca *s, const Leitura *leitura) {
    confere(s, leitura);
    s->iguais = mesma_imu(leitura, &s->ultima) ? s->iguais + 1 : 0;
    if (s->iguais >= IGUAIS_MAX) para(s, PARADA_SENSOR);
    for (int i = 0; i < 2; i++)
        if (fabsf(leitura->rodas[i] - s->ultima.rodas[i]) > RODA_SALTO) para(s, PARADA_SENSOR);
    s->ultima = *leitura;
}

void seguranca_conta(Seguranca *s, uint32_t gasto_us) {
    s->lentas = gasto_us > CICLO_US ? s->lentas + 1 : 0;
    if (s->lentas >= LENTAS_MAX) para(s, PARADA_ATRASO);
}

void seguranca_vigia(Seguranca *s, uint32_t agora_us) {
    if (agora_us - s->visto_us > SILENCIO_US) para(s, PARADA_ATRASO);
}
