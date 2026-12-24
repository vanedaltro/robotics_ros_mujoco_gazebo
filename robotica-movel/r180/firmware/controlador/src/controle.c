#include "controle.h"

#include <math.h>
#include <string.h>

#include "conta.h"
#include "controle_dados.h"

static const float PI_F = 3.14159265358979f;

static float volta(float angulo) { return angulo - 2 * PI_F * floorf((angulo + PI_F) / (2 * PI_F)); }

// Tabela com ângulos do servo igualmente espaçados, de SERVO_MIN a SERVO_MAX.
static float tabela(const float *valores, float servo) {
    float lugar = limita((servo - SERVO_MIN) / (SERVO_MAX - SERVO_MIN), 0, 1) * (TABELA - 1);
    int i = (int)lugar;
    if (i > TABELA - 2) i = TABELA - 2;
    return valores[i] + (valores[i + 1] - valores[i]) * (lugar - (float)i);
}

// Velocidade do eixo pelas rodas. Se elas discordam do giroscópio, uma patina: vale a mais coerente.
static float velocidade_rodas(float esquerda, float direita, float giro_rumo, float anterior) {
    esquerda += giro_rumo * BITOLA / 2;
    direita -= giro_rumo * BITOLA / 2;
    if (fabsf(direita - esquerda) < DESACORDO) return (esquerda + direita) / 2;
    return fabsf(esquerda - anterior) <= fabsf(direita - anterior) ? esquerda : direita;
}

// Kalman de ganho fixo: soma a aceleração e corrige devagar com as rodas.
static float filtra(FiltroVelocidade *f, float rodas, float aceleracao) {
    if (!f->iniciado) {
        f->velocidade = rodas;
        f->iniciado = true;
    }
    f->velocidade += (aceleracao - f->desvio) * PERIODO;
    float falta = rodas - f->velocidade;
    bool discorda = fabsf(falta) > FILTRO_LIMITE;
    f->fora = discorda ? f->fora + 1 : 0;
    // Discordância longa é erro do acelerômetro, e não roda patinando
    if (!discorda || f->fora > FILTRO_PACIENCIA) {
        f->velocidade += FILTRO_GANHO * falta;
        f->desvio -= FILTRO_APRENDE * falta;
    }
    return f->velocidade;
}

float controle_perna(const Controle *c) {
    return (tabela(TABELA_PERNA, c->servo[0]) + tabela(TABELA_PERNA, c->servo[1])) / 2;
}

// TABELA_PERNA ao contrário. O comprimento diminui quando o servo aumenta.
float controle_servo(float perna) {
    perna = limita(perna, PERNA_CURTA, PERNA_LONGA);
    int i = TABELA - 2;
    while (i > 0 && TABELA_PERNA[i] < perna) i--;
    float parte = (TABELA_PERNA[i] - perna) / (TABELA_PERNA[i] - TABELA_PERNA[i + 1]);
    return SERVO_MIN + (SERVO_MAX - SERVO_MIN) * ((float)i + parte) / (TABELA - 1);
}

// A placa da IMU anda mais que o eixo quando o corpo balança. Desconta isso antes e depois do filtro.
static float combina(Controle *c, float rodas) {
    const Leitura *l = &c->leitura;
    float cp = cosf(l->inclinacao), sp = sinf(l->inclinacao), cr = cosf(l->rolagem), sr = sinf(l->rolagem);
    float frente = l->aceleracao[0] * cp + (l->aceleracao[1] * sr + l->aceleracao[2] * cr) * sp;
    float balanco = (controle_perna(c) + IMU_ALTURA) * l->giro;
    return filtra(&c->filtro, rodas + balanco, frente) - balanco;
}

static void mede_erro(Controle *c) {
    float dx = c->pedido.x - c->x, dy = c->pedido.y - c->y;
    float cs = cosf(c->leitura.rumo), sn = sinf(c->leitura.rumo);
    c->erro[0] = cs * dx + sn * dy;
    c->erro[1] = -sn * dx + cs * dy;
    c->erro[2] = volta(c->pedido.rumo - c->leitura.rumo);
}

static void angulos_no_chao(const Controle *c, float angulos[2]) {
    for (int i = 0; i < 2; i++)
        angulos[i] = c->leitura.inclinacao + tabela(TABELA_CANELA, c->servo[i]) + c->leitura.rodas[i];
}

// Uma leitura já na escala da rede. A ordem é a do treino.
static void escala(const Controle *c, float *l) {
    const Leitura *s = &c->leitura;
    const Pedido *p = &c->pedido;
    float esquerda = (c->servo[0] - SERVO_MEIO) / SERVO_METADE, direita = (c->servo[1] - SERVO_MEIO) / SERVO_METADE;
    const float valores[CONTROLE_LEITURAS] = {
        (s->inclinacao - EQUILIBRIO) / GRAUS_6,
        s->giro / 2,
        s->rolagem / GRAUS_6,
        s->giro_rolagem / 2,
        c->velocidade / 0.3f,
        s->giro_rumo / 2,
        c->erro[0] / 0.2f,
        c->erro[1] / 0.2f,
        c->erro[2] / GRAUS_20,
        p->velocidade / VELOCIDADE_MAX,
        p->giro / GIRO_MAX,
        (p->perna - (PERNA_CURTA + PERNA_LONGA) / 2) / ((PERNA_LONGA - PERNA_CURTA) / 2),
        c->acao[0],
        c->acao[1],
        (esquerda + direita) / 2,
        (esquerda - direita) / 2,
    };
    for (int i = 0; i < CONTROLE_LEITURAS; i++) l[i] = limita(valores[i], -10, 10);
}

// Leitura guardada há `idade` decisões. Zero é a mais nova.
static const float *lembra(const Controle *c, int idade) {
    return c->historico[(c->proxima - 1 - idade + 2 * CONTROLE_HISTORICO) % CONTROLE_HISTORICO];
}

void controle_inicia(Controle *c, const Leitura *leitura, const Pedido *pedido, float servo) {
    memset(c, 0, sizeof *c);
    c->leitura = *leitura;
    c->pedido = *pedido;
    c->servo[0] = c->servo[1] = servo;
    c->acao[2] = (servo - SERVO_MEIO) / SERVO_METADE;
    angulos_no_chao(c, c->angulos);
    c->velocidade = velocidade_rodas(0, 0, leitura->giro_rumo, 0);
    c->x = c->velocidade * PERIODO * cosf(leitura->rumo);
    c->y = c->velocidade * PERIODO * sinf(leitura->rumo);
    mede_erro(c);
    for (int i = 0; i < CONTROLE_HISTORICO; i++) escala(c, c->historico[i]);
}

void controle_sente(Controle *c, const Leitura *leitura) {
    c->leitura = *leitura;
    float angulos[2], rodas[2];
    angulos_no_chao(c, angulos);
    for (int i = 0; i < 2; i++) {
        rodas[i] = RAIO * (angulos[i] - c->angulos[i]) / PERIODO;
        c->angulos[i] = angulos[i];
    }
    float pelas_rodas = velocidade_rodas(rodas[0], rodas[1], leitura->giro_rumo, c->velocidade);
    // A posição segue só as rodas: a que patina costuma voltar
    c->x += pelas_rodas * PERIODO * cosf(leitura->rumo);
    c->y += pelas_rodas * PERIODO * sinf(leitura->rumo);
    mede_erro(c);
    c->velocidade = combina(c, pelas_rodas);
}

void controle_pede(Controle *c, const Pedido *pedido) {
    c->pedido = *pedido;
    for (int i = 0; i < 3; i++)
        c->soma[i] = limita(c->soma[i] + c->erro[i] * DECISAO, -SOMA_MAX[i], SOMA_MAX[i]);
    escala(c, c->historico[c->proxima]);
    c->proxima = (c->proxima + 1) % CONTROLE_HISTORICO;
}

void controle_entrada(const Controle *c, float entrada[CONTROLE_ENTRADAS]) {
    static const int FINAS[] = {0, 1, 2, 4, 12}; // inclinação, giro, rolagem, velocidade e torque pedido
    static const int GROSSAS[] = {0, 4, 6};      // inclinação, velocidade e erro para a frente
    float *e = entrada;
    for (int idade = 2; idade >= 0; idade--, e += CONTROLE_LEITURAS)
        memcpy(e, lembra(c, idade), CONTROLE_LEITURAS * sizeof *e);
    for (int i = 0; i < 3; i++) *e++ = c->soma[i] / SOMA_MAX[i];
    for (int i = 0; i < 3; i++) *e++ = limita(c->erro[i] / PERTO[i], -5, 5);
    for (int i = 0; i < 2; i++) *e++ = limita(c->soma[i] / 0.02f, -5, 5);
    for (int idade = 31; idade >= 0; idade--)
        for (int i = 0; i < 5; i++) *e++ = lembra(c, idade)[FINAS[i]];
    for (int idade = 0; idade < CONTROLE_HISTORICO; idade += 5)
        for (int i = 0; i < 3; i++) *e++ = lembra(c, idade)[GROSSAS[i]];
    for (int i = 0; i < CONTROLE_FUTURO; i++) {
        *e++ = c->pedido.futuro[i][0] / VELOCIDADE_MAX;
        *e++ = c->pedido.futuro[i][1] / GIRO_MAX;
    }
}

void controle_age(Controle *c, const float acao[CONTROLE_ACOES]) {
    for (int i = 0; i < CONTROLE_ACOES; i++) c->acao[i] = limita(acao[i], -1, 1);
}

// O equilíbrio tem prioridade: o giro só usa o torque que sobra.
void controle_atua(Controle *c, Comando *comando) {
    float comum = TORQUE_MAX * c->acao[0], sobra = TORQUE_MAX - fabsf(comum);
    float giro = limita(TORQUE_GIRO * c->acao[1], -sobra, sobra);
    comando->torque[0] = comum - giro;
    comando->torque[1] = comum + giro;
    for (int i = 0; i < 2; i++) {
        float oposta = i == 0 ? c->acao[3] : -c->acao[3];
        float quer = limita(SERVO_MEIO + SERVO_METADE * (c->acao[2] + oposta), SERVO_SEGURO, SERVO_MAX);
        c->servo[i] += limita((quer - c->servo[i]) * PERIODO / SERVO_SUAVE, -SERVO_PASSO, SERVO_PASSO);
        comando->servo[i] = c->servo[i];
    }
}
