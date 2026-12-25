#include "classicos.h"

#include <math.h>
#include <string.h>

#include "classicos_dados.h"
#include "conta.h"

// O que os dois controladores olham, em relação ao pedido e na direção em que o robô aponta.
typedef struct {
    float posicao, velocidade, inclinacao, giro;
} Estado;

// Ganhos calculados para PERNAS comprimentos, igualmente espaçados. Entre dois, vai em linha reta.
static float programado(const float *valores, int colunas, float perna) {
    float lugar = limita((perna - PERNA_CURTA) / (PERNA_LONGA - PERNA_CURTA), 0, 1) * (PERNAS - 1);
    int i = (int)lugar;
    if (i > PERNAS - 2) i = PERNAS - 2;
    float antes = valores[i * colunas], depois = valores[(i + 1) * colunas];
    return antes + (depois - antes) * (lugar - (float)i);
}

static Estado observa(const Controle *c, float perna) {
    return (Estado){
        .posicao = -c->erro[0],
        .velocidade = c->velocidade - c->pedido.velocidade * cosf(c->erro[2]),
        .inclinacao = c->leitura.inclinacao - programado(EQUILIBRIOS, 1, perna),
        .giro = c->leitura.giro,
    };
}

// PD de rumo. Andando, aponta um pouco para o caminho se o robô estiver ao lado dele.
static float vira(const Controle *c) {
    float velocidade = c->pedido.velocidade;
    float mira = atan2f(c->erro[1], 0.08f) * limita(velocidade / 0.05f, -1, 1);
    return RUMO_KP * (c->erro[2] + limita(mira, -0.35f, 0.35f)) + RUMO_KD * (c->pedido.giro - c->leitura.giro_rumo);
}

static void monta(const Controle *c, float torque, float acao[CONTROLE_ACOES]) {
    acao[0] = limita(torque / TORQUE_MAX, -1, 1);
    acao[1] = vira(c) / TORQUE_GIRO;
    acao[2] = (controle_servo(c->pedido.perna) - SERVO_MEIO) / SERVO_METADE;
    acao[3] = 0;
}

static void anota(Classicos *k, const Estado *e) {
    memcpy(k->estado, (float[]){e->posicao, e->velocidade, e->inclinacao, e->giro}, sizeof k->estado);
}

void classicos_zera(Classicos *k) { memset(k, 0, sizeof *k); }

void classicos_lqr(Classicos *k, const Controle *c, float acao[CONTROLE_ACOES]) {
    float perna = controle_perna(c);
    Estado e = observa(c, perna);
    float k_velocidade = programado(LQR_GANHOS + 1, 4, perna);
    float k_giro = programado(LQR_GANHOS + 3, 4, perna) + LQR_ALAVANCA * k_velocidade; // mais peso no giro
    float *p = k->parcelas;
    p[0] = -programado(LQR_GANHOS, 4, perna) * e.posicao;
    p[1] = -k_velocidade * e.velocidade;
    p[2] = -programado(LQR_GANHOS + 2, 4, perna) * e.inclinacao;
    p[3] = -k_giro * e.giro;
    k->soma = limita(k->soma + c->erro[0] * PERIODO, -LQR_SOMA_MAX, LQR_SOMA_MAX);
    // Para ir à frente, o torque começa para trás e inclina o corpo
    p[4] = -LQR_KI * k->soma;
    anota(k, &e);
    monta(c, limita(p[0] + p[1] + p[2] + p[3], -TORQUE_MAX, TORQUE_MAX) + p[4], acao);
}

// Laço de fora: a posição pede velocidade, e a velocidade pede inclinação.
static void pid_velocidade(Classicos *k, const Controle *c, const Estado *e) {
    float quer = c->pedido.velocidade * cosf(c->erro[2]) - PID_POSICAO * e->posicao;
    float falta = limita(quer, -PID_VELOCIDADE_MAX, PID_VELOCIDADE_MAX) - c->velocidade;
    float proporcional = PID_VELOCIDADE_KP * falta;
    float candidata = k->integral + PID_VELOCIDADE_KI * falta * PID_CADA * PERIODO;
    float inclina = proporcional + candidata;
    float torque = PID_KP * (e->inclinacao - inclina) + PID_KD * k->giro;
    // Não acumula quando a inclinação ou o torque já chegaram ao limite
    bool presa = inclina * falta > PID_INCLINA_MAX * fabsf(falta) || torque * falta < -TORQUE_MAX * fabsf(falta);
    if (!presa) k->integral = candidata;
    k->alvo = limita(proporcional + k->integral, -PID_INCLINA_MAX, PID_INCLINA_MAX);
    k->quer = falta + c->velocidade;
    k->proporcional = proporcional;
}

void classicos_pid(Classicos *k, const Controle *c, float acao[CONTROLE_ACOES]) {
    Estado e = observa(c, controle_perna(c));
    if (k->contagem == 0) pid_velocidade(k, c, &e);
    k->contagem = (k->contagem + 1) % PID_CADA;
    k->giro += PID_FILTRO * (e.giro - k->giro);
    k->parcelas[0] = PID_KP * (e.inclinacao - k->alvo);
    k->parcelas[1] = PID_KD * k->giro;
    anota(k, &e);
    monta(c, k->parcelas[0] + k->parcelas[1], acao);
}
