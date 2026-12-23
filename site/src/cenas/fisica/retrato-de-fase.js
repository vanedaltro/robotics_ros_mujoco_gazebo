import { br, rk4 } from '../palco.js';
import { grafico } from './_comum.js';

export const descricao = 'Mapa com a posição na horizontal e a velocidade na vertical. Dois estados com a mesma posição e velocidades opostas seguem caminhos diferentes. Em cima, a foto das duas massas.';
export const dica = 'Em cima está o que a foto mostra; embaixo, o estado inteiro. As setas são Ax: para onde cada ponto do mapa vai. Com b negativo, o motor empurra a favor e tudo se afasta.';
export const opcoes = { plano: true, altura: 4.3, alvo: [0, 0, 0] };

const M = 2, K = 10, Q0 = 0.1, LENTO = 2.5, FIM = 5, QM = 0.32, VM = 0.8; // do capítulo; QM e VM são a borda do mapa

export default function (p) {
  const { COR } = p;
  const em = grafico(p, { canto: [-3, 0, -2.05], largura: 6, altura: 3.2, xs: [-QM, QM], ys: [-VM, VM] });
  p.linha([em(0, -VM), em(0, VM)], COR.apagado, 1.5);
  p.rotulo('posição (m)', em(0.27, -0.09)); p.rotulo('velocidade (m/s)', em(0.07, 0.75));
  const campo = [];
  for (let q = -0.28; q < 0.3; q += 0.08) for (let v = -0.7; v < 0.75; v += 0.2) campo.push({ q, v, seta: p.seta([0, 0, 0], [1, 0, 0], COR.risco, 0.014) });
  // A foto: as duas massas no trilho, mesma escala horizontal do mapa.
  p.linha([em(-QM, 0), em(QM, 0)].map(([x, y]) => [x, y, 1.55]), COR.apagado, 1.5);
  const estados = [[1, COR.turquesa], [-1, COR.laranja]].map(([sinal, cor]) => ({
    sinal, ponto: p.bola(0.09, cor), rastro: p.linha([], cor, 3.5), massa: p.caixote(0.34, 0.1, 0.22, cor),
  }));

  const refazer = { aoMudar: () => p.recomecar() };
  const v0 = p.faixa('Velocidade (±)', { min: 0, max: 0.7, passo: 0.05, valor: 0.5, unidade: 'm/s', ...refazer });
  const b = p.faixa('Amortecimento b', { min: -1, max: 12, passo: 0.5, valor: 4, unidade: 'N·s/m', ...refazer });
  const lerMais = p.leitura('Turquesa em 0,2 s'), lerMenos = p.leitura('Laranja em 0,2 s'), lerA = p.leitura('Autovalores de A');
  const f = ([q, v]) => [v, -(K * q + b.valor * v) / M];

  let n;
  p.inicio(() => {
    n = 0;
    for (const e of estados) { e.x = [Q0, e.sinal * v0.valor]; e.trilha = [em(...e.x)]; }
    for (const { q, v, seta } of campo) {
      const d = f([q, v]), dx = (d[0] * 3) / QM, dz = (d[1] * 1.6) / VM, k = 0.04 + 0.02 * Math.min(Math.hypot(dx, dz), 9), tam = Math.hypot(dx, dz) || 1;
      const [x, , z] = em(q, v);
      seta.mover([x, 1, z], [x + (dx / tam) * k * 1.6, 1, z + (dz / tam) * k * 1.6]);
    }
    const futuro = estados.map((e) => { let x = e.x; for (let i = 0; i < 200; i++) x = rk4(f, x, 0.001); return x[0]; });
    lerMais(`${br(futuro[0], 3)} m`); lerMenos(`${br(futuro[1], 3)} m`);
    const real = -b.valor / (2 * M), dentro = real ** 2 - K / M, raiz = Math.sqrt(Math.abs(dentro));
    lerA(dentro < 0 ? `${br(real, 2)} ± ${br(raiz, 2)}j` : `${br(real - raiz, 2)} e ${br(real + raiz, 2)}`);
  });
  p.fisica(0.01, (h) => {
    if (n++ * h >= FIM * LENTO) return;
    for (const e of estados) {
      if (Math.abs(e.x[0]) > QM || Math.abs(e.x[1]) > VM) continue; // saiu do mapa
      e.x = rk4(f, e.x, h / LENTO); e.trilha.push(em(...e.x));
    }
  });
  p.quadro(() => {
    for (const { x, trilha, ponto, rastro, massa, sinal } of estados) {
      const [cx, , cz] = em(...x);
      ponto.position.set(cx, -1, cz); rastro.pontos(trilha); massa.position.set(cx, -sinal, 1.68);
    }
  });
}
