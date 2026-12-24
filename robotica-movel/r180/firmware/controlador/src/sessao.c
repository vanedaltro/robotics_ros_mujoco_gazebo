#include "sessao.h"

#include <string.h>

static void decide(Sessao *s) {
    static float entrada[CONTROLE_ENTRADAS];
    float acao[CONTROLE_ACOES];
    controle_entrada(&s->controle, entrada);
    rede_inteira(&s->rede, entrada, acao);
    controle_age(&s->controle, acao);
    memcpy(s->saida.acao, s->controle.acao, sizeof s->saida.acao);
    for (int i = 0; i < 2; i++) controle_atua(&s->controle, &s->saida.comandos[i]);
}

static void inicia(Sessao *s, const MsgInicio *m) {
    controle_inicia(&s->controle, &m->leitura, &m->pedido, m->servo);
    s->saida.passo = 0;
    s->ativa = true;
    decide(s);
}

static void avanca(Sessao *s, const MsgPasso *m) {
    for (int i = 0; i < 2; i++) controle_sente(&s->controle, &m->leituras[i]);
    controle_pede(&s->controle, &m->pedido);
    s->saida.passo = m->passo;
    decide(s);
}

static size_t responde(Sessao *s, uint8_t quadro[QUADRO_MAX]) {
    return protocolo_monta(quadro, MSG_SAIDA, &s->saida, sizeof s->saida);
}

size_t sessao_atende(Sessao *s, const Mensagem *mensagem, uint8_t quadro[QUADRO_MAX]) {
    uint32_t antes = s->relogio_us();
    if (mensagem->tipo == MSG_INICIO && mensagem->tamanho == sizeof(MsgInicio)) {
        MsgInicio m;
        memcpy(&m, mensagem->conteudo, sizeof m);
        inicia(s, &m);
    } else if (mensagem->tipo == MSG_PASSO && mensagem->tamanho == sizeof(MsgPasso)) {
        MsgPasso m;
        memcpy(&m, mensagem->conteudo, sizeof m);
        // A resposta se perdeu no caminho: manda a mesma, sem andar de novo
        if (s->ativa && m.passo == s->saida.passo) return responde(s, quadro);
        // A placa pode ter reiniciado no meio do ensaio
        if (!s->ativa || m.passo != s->saida.passo + 1) {
            MsgErro erro = {s->saida.passo};
            return protocolo_monta(quadro, MSG_ERRO, &erro, sizeof erro);
        }
        avanca(s, &m);
    } else {
        return 0;
    }
    s->saida.tempo_us = s->relogio_us() - antes;
    return responde(s, quadro);
}
