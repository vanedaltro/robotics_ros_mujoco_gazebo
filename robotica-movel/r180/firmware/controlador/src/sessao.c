#include "sessao.h"

#include <string.h>

// Rodas sem força e servos parados onde estavam. Vale até o próximo MSG_INICIO.
static void desliga(Sessao *s) {
    s->saida.parada = s->seguranca.parada;
    memset(s->saida.acao, 0, sizeof s->saida.acao);
    for (int i = 0; i < 2; i++) {
        memset(s->saida.comandos[i].torque, 0, sizeof s->saida.comandos[i].torque);
        memcpy(s->saida.comandos[i].servo, s->controle.servo, sizeof s->controle.servo);
    }
}

// Uma leitura ruim não chega ao controlador: um número inválido estragaria a memória dele.
static bool sente(Sessao *s, const Leitura *leitura) {
    seguranca_sente(&s->seguranca, leitura);
    if (s->seguranca.parada) return false;
    controle_sente(&s->controle, leitura);
    return true;
}

static void pensa(Sessao *s) {
    static float entrada[CONTROLE_ENTRADAS];
    float acao[CONTROLE_ACOES];
    switch (s->saida.controlador) {
    case CONTROLADOR_LQR: classicos_lqr(&s->classicos, &s->controle, acao); break;
    case CONTROLADOR_PID: classicos_pid(&s->classicos, &s->controle, acao); break;
    default:
        controle_entrada(&s->controle, entrada);
        rede_inteira(&s->rede, entrada, acao);
    }
    controle_age(&s->controle, acao);
    memcpy(s->saida.acao, s->controle.acao, sizeof s->saida.acao);
}

// A rede decide os dois períodos de uma vez. Os clássicos só o primeiro: o segundo espera a leitura do meio.
static void decide(Sessao *s) {
    if (s->seguranca.parada) return;
    pensa(s);
    controle_atua(&s->controle, &s->saida.comandos[0]);
    if (s->saida.controlador == CONTROLADOR_REDE)
        controle_atua(&s->controle, &s->saida.comandos[1]);
    else
        s->saida.comandos[1] = s->saida.comandos[0];
}

static bool inicia(Sessao *s, const Mensagem *mensagem) {
    MsgInicio m;
    memcpy(&m, mensagem->conteudo, sizeof m);
    if (m.controlador >= CONTROLADORES) return false;
    seguranca_inicia(&s->seguranca, &m.leitura, s->relogio_us());
    controle_inicia(&s->controle, &m.leitura, &m.pedido, m.servo);
    classicos_zera(&s->classicos);
    s->saida.passo = 0;
    s->saida.parada = PARADA_NENHUMA;
    s->saida.controlador = m.controlador;
    s->no_meio = false;
    s->ativa = true;
    decide(s);
    return true;
}

static bool avanca(Sessao *s, const Mensagem *mensagem) {
    MsgPasso m;
    memcpy(&m, mensagem->conteudo, sizeof m);
    if (m.controlador >= CONTROLADORES) return false;
    // Quem assume começa sem nada acumulado. A estimativa e o histórico são de todos e continuam
    if (m.controlador != s->saida.controlador) classicos_zera(&s->classicos);
    s->saida.controlador = m.controlador;
    int primeira = s->no_meio ? 1 : 0;
    s->no_meio = false;
    for (int i = primeira; i < 2; i++)
        if (!sente(s, &m.leituras[i])) return true;
    controle_pede(&s->controle, &m.pedido);
    decide(s);
    return true;
}

static bool corrige(Sessao *s, const Mensagem *mensagem) {
    MsgMeio m;
    memcpy(&m, mensagem->conteudo, sizeof m);
    s->no_meio = true;
    if (!sente(s, &m.leitura)) return true;
    pensa(s);
    controle_atua(&s->controle, &s->saida.comandos[1]);
    return true;
}

static size_t responde(Sessao *s, uint8_t quadro[QUADRO_MAX]) {
    return protocolo_monta(quadro, MSG_SAIDA, &s->saida, sizeof s->saida);
}

// A placa pode ter reiniciado no meio do ensaio, e a leitura do meio só existe para os clássicos, uma por passo.
static bool na_ordem(const Sessao *s, uint8_t tipo, uint32_t passo) {
    if (!s->ativa || passo != s->saida.passo + 1) return false;
    return tipo == MSG_PASSO || (s->saida.controlador != CONTROLADOR_REDE && !s->no_meio);
}

size_t sessao_atende(Sessao *s, const Mensagem *mensagem, uint8_t quadro[QUADRO_MAX]) {
    uint32_t antes = s->relogio_us(), passo = 0;
    s->seguranca.visto_us = antes;
    bool comeco = mensagem->tipo == MSG_INICIO && mensagem->tamanho == sizeof(MsgInicio);
    bool inteiro = mensagem->tipo == MSG_PASSO && mensagem->tamanho == sizeof(MsgPasso);
    bool meio = mensagem->tipo == MSG_MEIO && mensagem->tamanho == sizeof(MsgMeio);
    if (!comeco && !inteiro && !meio) return 0;
    if (!comeco) {
        memcpy(&passo, mensagem->conteudo, sizeof passo);
        // A resposta se perdeu no caminho: manda a mesma, sem andar de novo
        if (s->ativa && passo == s->saida.passo) return responde(s, quadro);
        if (!na_ordem(s, mensagem->tipo, passo)) {
            MsgErro erro = {s->saida.passo};
            return protocolo_monta(quadro, MSG_ERRO, &erro, sizeof erro);
        }
    }
    bool feito = comeco ? inicia(s, mensagem) : inteiro ? avanca(s, mensagem) : corrige(s, mensagem);
    if (!feito) return 0;
    s->saida.passo = passo;
    s->saida.tempo_us = s->relogio_us() - antes;
    seguranca_conta(&s->seguranca, s->saida.tempo_us);
    if (s->seguranca.parada) desliga(s);
    return responde(s, quadro);
}

bool sessao_vigia(Sessao *s) {
    if (!s->ativa) return true;
    seguranca_vigia(&s->seguranca, s->relogio_us());
    if (s->seguranca.parada) desliga(s);
    return s->seguranca.parada != PARADA_NENHUMA;
}
