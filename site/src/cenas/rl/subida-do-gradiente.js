import { br, limitar } from '../palco.js';
import { sorteador, superficie } from '../estimacao/_comum.js';
import { ESCALA, PASSOS, avancar, caiu, comando, partida, recompensa, testar } from './_pendulo.js';

export const descricao = 'Um morro mostra a nota do pêndulo para cada par de ganhos. Três bolinhas sobem o morro por gradiente de política, cada uma com um jeito de dar crédito às decisões.';
export const dica = 'O chão são os dois ganhos; a altura, a nota. Ponha 4 pêndulos por coleta: a laranja vira bêbada, e a turquesa ainda sobe. O algoritmo nunca vê o morro.';
export const opcoes = { camera: [-4.6, -5.8, 5.2], alvo: [0.1, 0, 0.35] };

const SIGMA = 0.4, GAMA = 0.98, RODADAS = 40;

function coletar(theta, s, quantos) {
  return Array.from({ length: quantos }, () => {
    let e = partida(s); const ep = [];
    for (let k = 0; k < PASSOS; k++) {
      const x = [e[0] / ESCALA[0], e[1] / ESCALA[1]], eps = s.normal(), a = comando(theta, e) + SIGMA * eps, novo = avancar(e, a), fim = caiu(novo);
      ep.push({ x, empurrao: eps / SIGMA, nota: recompensa(e, a) - (fim ? 10 : 0) });
      e = novo;
      if (fim) break;
    }
    let soma = 0;
    for (let k = ep.length - 1; k >= 0; k--) ep[k].G = soma = ep[k].nota + GAMA * soma;
    return { ep, fim: caiu(e) ? null : [e[0] / ESCALA[0], e[1] / ESCALA[1]] };
  });
}
/** Peso de cada decisão, em três dos quatro métodos do capítulo 8.7. */
const parabola = ([a, w]) => [1, a * a, a * w, w * w], valor = (c, x) => (x ? parabola(x).reduce((s, v, i) => s + v * c[i], 0) : 0);
const METODOS = {
  'retorno total': (lote) => lote.map(({ ep }) => ep.map(() => ep[0].G)),
  'menos a média': (lote) => {
    const media = Array.from({ length: PASSOS }, (_, k) => { const g = lote.filter((e) => e.ep.length > k).map((e) => e.ep[k].G); return g.reduce((s, v) => s + v, 0) / Math.max(1, g.length); });
    return lote.map(({ ep }) => ep.map((d, k) => d.G - media[k]));
  },
  'ator-crítico': (lote, memoria) => {
    const c = memoria.critico ?? [0, 0, 0, 0], H = Array.from({ length: 4 }, () => [0, 0, 0, 0, 0]);
    const pesos = lote.map(({ ep, fim }) => ep.map((d, k) => {
      const alvo = d.nota + GAMA * valor(c, k + 1 < ep.length ? ep[k + 1].x : fim), f = parabola(d.x);
      for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) H[i][j] += f[i] * f[j]; H[i][4] += f[i] * alvo; }
      return alvo - valor(c, d.x);
    }));
    // Mínimos quadrados do crítico por Gauss–Jordan nas equações normais.
    for (let i = 0; i < 4; i++) { const pivo = H[i][i] + 1e-9; H[i] = H[i].map((v) => v / pivo); for (let l = 0; l < 4; l++) if (l !== i) { const f = H[l][i]; H[l] = H[l].map((v, j) => v - f * H[i][j]); } }
    memoria.critico = H.map((l) => l[4]);
    return pesos;
  },
};
export function gradiente(metodo, theta, s, quantos, memoria = {}) {
  const lote = coletar(theta, s, quantos), pesos = METODOS[metodo](lote, memoria), g = [0, 0];
  lote.forEach(({ ep }, n) => ep.forEach((d, k) => { for (const i of [0, 1]) g[i] += (pesos[n][k] * d.empurrao * d.x[i]) / quantos; }));
  return g;
}

export default function (p) {
  const { COR } = p, N = 41, FAIXA = [[-1, 4], [-1, 3.5]], E = 1.1;
  const X = (a) => (a - 1.5) * E, Y = (b) => (b - 1.25) * E, Z = (nota) => limitar(nota / 200, -0.05, 1) * 1.7;
  // O morro é calculado uma vez, com as mesmas partidas em todos os pontos. Uns 200 ms.
  const nota = (a, b) => testar([a, b], sorteador(5), 10).nota;
  const mapa = Array.from({ length: N * N }, (_, k) => nota(-1 + (5 * (k % N)) / (N - 1), -1 + (4.5 * Math.floor(k / N)) / (N - 1)));
  superficie(p, { nx: N, ny: N, x: FAIXA[0].map(X), y: FAIXA[1].map(Y), extra: { transparent: true, opacity: 0.85 } }).atualizar((i, j) => [Z(mapa[j * N + i]), 0.5 * limitar(mapa[j * N + i] / 200, 0, 1)]);
  const altura = (a, b) => { // interpola o morro, para a trilha não afundar nele
    const u = limitar(((a + 1) / 5) * (N - 1), 0, N - 1.001), v = limitar(((b + 1) / 4.5) * (N - 1), 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, m = (di, dj) => mapa[(j + dj) * N + i + di];
    return Z((1 - fv) * ((1 - fu) * m(0, 0) + fu * m(1, 0)) + fv * ((1 - fu) * m(0, 1) + fu * m(1, 1)));
  };
  p.rotulo('ganho da inclinação', [X(1.8), Y(-1.25), 0], COR.apagado); p.rotulo('ganho da taxa', [X(-1.2), Y(1.6), 0], COR.apagado);
  p.linha([[X(0), Y(0), 0], [X(0), Y(0), 0.9]], COR.claro, 1.5); p.rotulo('partida: ganhos zero', [X(0), Y(0), 1], COR.claro);
  p.linha([[X(2.85), Y(1.38), 1.6], [X(2.85), Y(1.38), 2.3]], COR.claro, 1.5); p.rotulo('LQR', [X(2.85), Y(1.38), 2.42], COR.claro);

  const alpinistas = [['retorno total', COR.laranja], ['menos a média', COR.turquesa], ['ator-crítico', COR.amarelo]].map(([nome, cor]) => ({ nome, bola: p.bola(0.085, cor), trilha: p.linha([], cor, 4), leitura: null }));
  alpinistas.forEach((a) => { a.bola.renderOrder = a.trilha.renderOrder = 3; a.trilha.material.depthTest = false; a.trilha.material.transparent = a.bola.material.transparent = true; });
  const quantos = p.faixa('Pêndulos por coleta', { min: 2, max: 64, passo: 2, valor: 32, aoMudar: () => p.recomecar() });
  p.botao('Outro sorteio', () => { semente += 10; p.recomecar(); }, { destaque: true });
  const lr = p.leitura('Rodada'); alpinistas.forEach((a) => { a.leitura = p.leitura(`Nota: ${a.nome}`); });

  let semente = 0, rodada, espera;
  const ponto = ([a, b]) => { const u = limitar(a, -1, 4), v = limitar(b, -1, 3.5); return [X(u), Y(v), altura(u, v) + 0.06]; };
  const pousar = (a) => { a.pontos.push(ponto(a.theta)); a.trilha.pontos(a.pontos); a.bola.position.set(...a.pontos.at(-1)); a.leitura(br(testar(a.theta, sorteador(1), 50).nota, 0)); };
  p.inicio(() => {
    rodada = 0; espera = 0.8;
    alpinistas.forEach((a, i) => { Object.assign(a, { theta: [0, 0], memoria: {}, sorte: sorteador(semente + i), pontos: [] }); pousar(a); });
  });
  p.quadro((_, dt) => {
    espera -= dt;
    if (espera < 0 && rodada < RODADAS) {
      for (const a of alpinistas) {
        const g = gradiente(a.nome, a.theta, a.sorte, quantos.valor, a.memoria), n = Math.hypot(...g) || 1;
        a.theta = a.theta.map((v, i) => v + (0.1 * g[i]) / n); // passo de tamanho fixo, como no capítulo
        pousar(a);
      }
      rodada++; espera = 0.25;
    }
    lr(`${rodada} de ${RODADAS}`);
  });
}
