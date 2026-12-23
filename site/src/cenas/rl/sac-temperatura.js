import { br, limitar } from '../palco.js';
import { sorteador, superficie } from '../estimacao/_comum.js';
import { ESCALA, PASSOS, avaliar, avancar, caiu, partida, plateia, recompensa } from './_pendulo.js';
import { Adam, Rede, nuvem, trabalhar } from './_rede.js';

export const descricao = 'Uma superfície mostra o valor que o crítico do SAC dá a cada comando em cada inclinação. As bolinhas são comandos sorteados pelo robô: começam espalhadas e se juntam na crista conforme ele aprende.';
export const dica = 'Bolinha espalhada é dúvida; bolinha na crista é decisão. Fixe a temperatura em 5: o prêmio pela dúvida fica tão alto que elas demoram a se juntar, e as quedas se acumulam.';
export const opcoes = { camera: [-2.2, -6.6, 4.6], alvo: [0.5, 0, 0.5] };

const GAMA = 0.98, LOTE = 64, DECISOES = 6000, LOG2PI = Math.log(2 * Math.PI);
const olhar = (e) => [e[0] / ESCALA[0], e[1] / ESCALA[1]], softplus = (x) => (x > 30 ? x : Math.log1p(Math.exp(x)));

/** O programa do capítulo 8.9: um ator, dois críticos, duas cópias lentas. alfa null = temperatura automática. */
export class SAC {
  constructor({ alfa = null, semente = 0 } = {}) {
    const s = sorteador(semente), critico = () => new Rede([3, 64, 64, 1], s);
    Object.assign(this, { s, automatica: alfa === null, logAlfa: Float64Array.of(Math.log(alfa ?? 0.2)), gAlfa: new Float64Array(1), adamAlfa: new Adam(1, 1e-3), k: 0, quedas: 0, idade: 0, lembrancas: [], estado: partida(s) });
    this.ator = new Rede([2, 64, 64, 2], s); this.criticos = [critico(), critico()]; this.lentos = [critico(), critico()];
    this.lentos.forEach((l, i) => l.aproximar(this.criticos[i]));
  }
  get alfa() { return Math.exp(this.logAlfa[0]); }
  decidir = (e) => Math.tanh(this.ator.frente(olhar(e))[0]);
  sortear(x) {
    const [media, bruto] = this.ator.frente(x), ls = limitar(bruto, -5, 1), sigma = Math.exp(ls), eps = this.s.normal(), z = media + sigma * eps;
    return { a: Math.tanh(z), eps, sigma, livre: ls === bruto, logp: -0.5 * eps * eps - ls - 0.5 * LOG2PI - 2 * (Math.LN2 - z - softplus(-2 * z)) };
  }
  menorQ(redes, x, a) { const q = redes.map((r) => r.frente([...x, a])[0]), i = q[0] <= q[1] ? 0 : 1; return [q[i], redes[i]]; }
  treinar() {
    const { s, estado } = this, a = this.k < 500 ? s.uniforme(-1, 1) : this.sortear(olhar(estado)).a, novo = avancar(estado, a), fim = caiu(novo);
    this.lembrancas.push({ x: olhar(estado), a, r: recompensa(estado, a) - (fim ? 10 : 0), x2: olhar(novo), fim });
    this.quedas += fim;
    if (fim || ++this.idade === PASSOS) { this.estado = partida(s); this.idade = 0; } else this.estado = novo;
    if (this.k++ >= 500) this.estudar();
  }
  estudar() {
    const { s, ator, criticos, lentos, lembrancas, alfa } = this, lote = Array.from({ length: LOTE }, () => lembrancas[s.inteiro(lembrancas.length)]);
    for (const l of lote) {
      const n = this.sortear(l.x2), y = l.r + (l.fim ? 0 : GAMA * (this.menorQ(lentos, l.x2, n.a)[0] - alfa * n.logp));
      for (const c of criticos) c.tras([(2 * (c.frente([...l.x, l.a])[0] - y)) / LOTE]);
    }
    criticos.forEach((c) => c.aprender());
    for (const { x } of lote) {
      const n = this.sortear(x), dQ = this.menorQ(criticos, x, n.a)[1].tras([1], false)[2]; // derivada por dentro do crítico
      const dz = 2 * alfa * n.a - dQ * (1 - n.a ** 2);
      ator.tras([dz / LOTE, n.livre ? (dz * n.sigma * n.eps - alfa) / LOTE : 0]);
      if (this.automatica) this.gAlfa[0] -= (alfa * (n.logp - 1)) / LOTE;
    }
    ator.aprender();
    if (this.automatica) this.adamAlfa.aplicar(this.logAlfa, this.gAlfa);
    lentos.forEach((l, i) => l.aproximar(criticos[i], 0.005));
  }
  nota(quantos = 10) { return avaliar(this.decidir, sorteador(1), quantos).nota; }
}

export default function (p) {
  const { COR } = p, N = 31, X = 1.8, Y = 1.4, B = 60, A = (i) => -2 + (4 * i) / (N - 1), U = (j) => -1 + (2 * j) / (N - 1);
  // Altura: quanto o comando perde para o melhor comando daquela mesma inclinação.
  const Z = (q, melhor) => 1.1 * Math.exp((q - melhor) / 0.5);
  const mapa = superficie(p, { nx: N, ny: N, x: [-X, X], y: [-Y, Y] });
  p.linha([[-X, -Y, 0], [X, -Y, 0], [X, Y, 0], [-X, Y, 0], [-X, -Y, 0]], COR.risco, 1.5);
  p.rotulo('inclinação', [0, -Y - 0.35, 0], COR.apagado); p.rotulo('comando −1', [-X - 0.45, -Y, 0], COR.apagado); p.rotulo('comando 1', [-X - 0.45, Y, 0], COR.apagado); p.rotulo('crista: o melhor comando', [0, Y, 1.55], COR.laranja);
  const sorteios = nuvem(p, B, COR.amarelo, 0.045), dados = sorteador(9), fixos = Array.from({ length: B }, (_, i) => [-2 + (4 * (i + 0.5)) / B, dados.normal()]);

  let agente, nota, medida;
  const pendulo = plateia(p, COR.turquesa, sorteador(3), (e) => agente.decidir(e), 1.4); pendulo.position.set(3, 0, 0);
  const temperatura = p.faixa('Temperatura fixa', { min: 0, max: 5, passo: 0.1, valor: 0.2, casas: 1, aoMudar: () => escolher(false) });
  let automatica = true;
  const escolher = (auto) => { automatica = auto; troca.textContent = auto ? 'Fixar a temperatura' : 'Deixar no automático'; p.recomecar(); };
  const troca = p.botao('Fixar a temperatura', () => escolher(!automatica), { destaque: true });
  const lk = p.leitura('Decisões'), lt = p.leitura('Temperatura'), ln = p.leitura('Nota (máximo 200)'), lc = p.leitura('Quedas no treino');

  const Q = (a, u) => agente.menorQ(agente.criticos, [a, 0], u)[0];
  const pintar = () => {
    const q = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => Q(A(i), U(j)))), melhor = q.map((l) => Math.max(...l));
    mapa.atualizar((i, j) => { const z = Z(q[i][j], melhor[i]); return [z, z / 1.1]; });
    sorteios.mostrar(fixos.map(([a, eps]) => {
      const [m, ls] = agente.ator.frente([a, 0]), u = Math.tanh(m + Math.exp(limitar(ls, -5, 1)) * eps), topo = Math.max(...Array.from({ length: N }, (_, j) => Q(a, U(j))));
      return [(a / 2) * X, u * Y, Math.min(1.1, Z(Q(a, u), topo)) + 0.05];
    }));
  };
  p.inicio(() => { agente = new SAC({ alfa: automatica ? null : Math.max(1e-6, temperatura.valor) }); nota = agente.nota(); medida = 0; pintar(); });
  p.quadro((_, dt) => {
    if (dt > 0 && agente.k < DECISOES) {
      trabalhar(10, () => { agente.treinar(); return agente.k < DECISOES; });
      if (agente.k - medida >= 250) { medida = agente.k; nota = agente.nota(); }
      pintar();
    }
    lk(`${agente.k} de ${DECISOES}`); lt(br(agente.alfa, 3)); ln(br(nota, 0)); lc(`${agente.quedas}`);
  });
}
