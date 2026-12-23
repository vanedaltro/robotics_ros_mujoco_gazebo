import { br, limitar } from '../palco.js';
import { sorteador, superficie } from '../estimacao/_comum.js';
import { grafico } from '../controle/_comum.js';
import { ESCALA, PASSOS, avaliar, avancar, caiu, partida, plateia, recompensa } from './_pendulo.js';
import { Adam, Rede, nuvem, trabalhar } from './_rede.js';

export const descricao = 'Bolinhas são decisões reais do pêndulo sobre a superfície do objetivo do PPO. A cada rodada elas partem da razão 1 e se espalham; a superfície fica plana onde o corte age. Um gráfico mostra a nota por rodada.';
export const dica = 'Toda rodada começa com as bolinhas em razão 1. Elas atravessam a linha do corte: ele tira o incentivo, mas não é parede. Leve o passo a 0,01 e veja a nota subir e desabar, mesmo com corte.';
export const opcoes = { camera: [-1.4, -8.4, 5], alvo: [0.2, 0, 0.35] };

const GAMA = 0.98, LAMBDA = 0.95, ROBOS = 16, COLETA = 128, LOTE = 256, EPOCAS = 10, RODADAS = 40;
const olhar = (e) => [e[0] / ESCALA[0], e[1] / ESCALA[1]];
export const objetivo = (razao, A, corte = 0.2) => Math.min(razao * A, limitar(razao, 1 - corte, 1 + corte) * A);

/** O programa do capítulo 8.8. treinar() faz um lote de 256; a cada 80 lotes, uma rodada nova. */
export class PPO {
  constructor({ passo = 1e-3, corte = 0.2, semente = 0 } = {}) {
    const s = sorteador(semente), opcoes = { passo, ativacao: 'tanh' };
    Object.assign(this, { s, corte, rodada: 0, quedas: 0, lotes: 0, notas: [], logSigma: Float64Array.of(-0.7), gSigma: new Float64Array(1), adamSigma: new Adam(1, passo) });
    this.ator = new Rede([2, 32, 32, 1], s, { ...opcoes, ultima: 0.01 }); this.critico = new Rede([2, 32, 32, 1], s, opcoes);
    this.robos = Array.from({ length: ROBOS }, () => ({ e: partida(s), idade: 0 }));
    this.coletar();
  }
  decidir = (e) => this.ator.frente(olhar(e))[0];
  logp(x, a) { const l = this.logSigma[0]; return -0.5 * ((a - this.ator.frente(x)[0]) / Math.exp(l)) ** 2 - l; } // sem a constante, que some na razão
  coletar() {
    const { s, critico } = this, sigma = Math.exp(this.logSigma[0]);
    this.dados = [];
    for (const r of this.robos) {
      const trecho = [];
      for (let t = 0; t < COLETA; t++) {
        const x = olhar(r.e), a = this.ator.frente(x)[0] + sigma * s.normal(), novo = avancar(r.e, a), queda = caiu(novo), fim = queda || ++r.idade === PASSOS;
        const V = critico.frente(x)[0], V2 = queda ? 0 : critico.frente(olhar(novo))[0];
        trecho.push({ x, a, V, fim, delta: recompensa(r.e, a) - (queda ? 10 : 0) + GAMA * V2 - V, antes: this.logp(x, a) });
        this.quedas += queda;
        if (fim) { r.e = partida(s); r.idade = 0; } else r.e = novo;
      }
      for (let t = COLETA - 1, soma = 0; t >= 0; t--) { const d = trecho[t]; soma = d.delta + (d.fim ? 0 : GAMA * LAMBDA * soma); d.A = soma; d.alvo = soma + d.V; }
      this.dados.push(...trecho);
    }
    const n = this.dados.length, media = this.dados.reduce((c, d) => c + d.A, 0) / n, desvio = Math.sqrt(this.dados.reduce((c, d) => c + (d.A - media) ** 2, 0) / n);
    for (const d of this.dados) d.A = (d.A - media) / desvio;
    this.amostra = this.dados.filter((_, i) => i % 11 === 0); // as que aparecem na tela
  }
  embaralhar() { const d = this.dados; for (let i = d.length - 1; i > 0; i--) { const j = this.s.inteiro(i + 1); [d[i], d[j]] = [d[j], d[i]]; } }
  razao(d) { return Math.exp(this.logp(d.x, d.a) - d.antes); }
  treinar() {
    const { ator, critico, dados, corte } = this, porEpoca = dados.length / LOTE, inicio = (this.lotes % porEpoca) * LOTE, s2 = Math.exp(2 * this.logSigma[0]);
    if (inicio === 0) this.embaralhar();
    for (const d of dados.slice(inicio, inicio + LOTE)) {
      const razao = this.razao(d), desvio = d.a - ator.saidas.at(-1)[0];
      if (razao * d.A <= limitar(razao, 1 - corte, 1 + corte) * d.A) { // fora do trecho plano: há incentivo
        const g = (-razao * d.A) / LOTE;
        ator.tras([(g * desvio) / s2]); this.gSigma[0] += g * (desvio ** 2 / s2 - 1);
      }
      critico.tras([(0.01 * (critico.frente(d.x)[0] - d.alvo)) / LOTE]);
    }
    ator.aprender(); critico.aprender(); this.adamSigma.aplicar(this.logSigma, this.gSigma);
    if (++this.lotes === porEpoca * EPOCAS) { this.lotes = 0; this.rodada++; this.notas.push(this.nota()); if (this.rodada < RODADAS) this.coletar(); }
  }
  nota() { return avaliar(this.decidir, sorteador(1), 20).nota; }
}

export default function (p) {
  const { COR } = p, N = 41, R = [0.2, 2], VA = 2.2, X = (r) => -3.2 + ((limitar(r, ...R) - R[0]) / (R[1] - R[0])) * 3.6, Y = (a) => (limitar(a, -VA, VA) / VA) * 1.5, Z = (o) => 0.6 + 0.3 * limitar(o, -3.4, 3.4);
  const r = (i) => R[0] + ((R[1] - R[0]) * i) / (N - 1), a = (j) => -VA + (2 * VA * j) / (N - 1);
  const mapa = superficie(p, { nx: N, ny: N, x: R.map(X), y: [Y(-VA), Y(VA)], extra: { transparent: true, opacity: 0.8 } });
  const parede = (raz, cor, larg) => p.linha([], cor, larg), centro = parede(1, COR.claro, 2), cortes = [parede(0, COR.laranja, 3), parede(0, COR.laranja, 3)];
  const fio = (linha, raz, corte) => linha.pontos(Array.from({ length: N }, (_, j) => [X(raz), Y(a(j)), Z(objetivo(raz, a(j), corte)) + 0.015]));
  p.rotulo('razão nova/antiga', [X(1.1), Y(-VA) - 0.45, -0.35], COR.apagado); p.rotulo('1', [X(1), Y(-VA) - 0.12, -0.12], COR.claro);
  p.rotulo('ação boa', [X(0.2) + 0.1, Y(VA) + 0.1, 0.95], COR.apagado); p.rotulo('ação ruim', [X(0.2) + 0.1, Y(-VA) - 0.12, 0.25], COR.apagado);
  const decisoes = nuvem(p, 200, COR.amarelo, 0.032);

  const g = grafico(p, { em: [1.2, 0.6, 0.2], largura: 2.6, altura: 1.5, t: [0, RODADAS], v: [-10, 200] }), curva = g.curva(COR.turquesa);
  p.rotulo('nota por rodada', [2.5, 0.6, 1.95], COR.claro); p.rotulo('200', [1.0, 0.6, 1.7], COR.apagado); p.rotulo('40', [3.8, 0.6, 0.05], COR.apagado);

  let agente, comCorte = true;
  plateia(p, COR.turquesa, sorteador(3), (e) => agente.decidir(e), 1.1).position.set(2.4, -1.2, -0.5);
  const passo = p.faixa('Passo do otimizador', { min: 0.001, max: 0.01, passo: 0.001, valor: 0.001, casas: 3, aoMudar: () => p.recomecar() });
  const troca = p.botao('Tirar o corte', () => { comCorte = !comCorte; troca.textContent = comCorte ? 'Tirar o corte' : 'Pôr o corte'; p.recomecar(); }, { destaque: true });
  const lr = p.leitura('Rodada'), ln = p.leitura('Nota (máximo 200)'), lp = p.leitura('Pior nota após a 10ª'), lf = p.leitura('Razão fora de 0,8 a 1,2');

  const pintar = () => {
    let fora = 0;
    decisoes.mostrar(agente.amostra.map((d) => { const raz = agente.razao(d); fora += Math.abs(raz - 1) > 0.2; return [X(raz), Y(d.A), Z(objetivo(raz, limitar(d.A, -VA, VA), agente.corte)) + 0.04]; }));
    lf(`${br((100 * fora) / agente.amostra.length, 0)}%`);
    curva.dados(agente.notas.map((n, i) => [i + 1, n]));
  };
  p.inicio(() => {
    const corte = comCorte ? 0.2 : Infinity;
    agente = new PPO({ passo: passo.valor, corte });
    mapa.atualizar((i, j) => { const o = objetivo(r(i), a(j), corte); return [Z(o), 0.5 * limitar((o + 3) / 6, 0, 1)]; });
    fio(centro, 1, corte); cortes.forEach((l, i) => { l.visible = comCorte; fio(l, i ? 1.2 : 0.8, corte); });
    pintar();
  });
  p.quadro((_, dt) => {
    if (dt > 0 && agente.rodada < RODADAS) { const antes = agente.rodada; trabalhar(9, () => { agente.treinar(); return agente.rodada === antes; }); pintar(); }
    lr(`${agente.rodada} de ${RODADAS}`); ln(agente.notas.length ? br(agente.notas.at(-1), 0) : '—');
    const tarde = agente.notas.slice(10); lp(tarde.length ? br(Math.min(...tarde), 0) : '—');
  });
}
