import { br, rk4 } from '../palco.js';
import { grafico, mola } from './_comum.js';

export const descricao = 'A mesma massa com mola e amortecedor calculada de três formas: solução exata, método de Euler e RK4. Você escolhe o passo de tempo.';
export const dica = 'Oscilador do capítulo, em câmera lenta, até 3,15 s. O limite aqui é b/k = 0,4 s: acima dele, Euler inventa energia. Diminua o passo e veja quem melhora primeiro.';
export const opcoes = { camera: [0, -7.6, 2.4], alvo: [0, 0, 1.75] };

const FIM = 3.15, LENTO = 1.6, REPOUSO = 1.55, TETO = 1.5; // s, vezes, m, m
const f = ([q, v]) => [v, -5 * q - 2 * v]; // 2 kg, 4 N·s/m e 10 N/m
const exata = (t) => Math.exp(-t) * (Math.cos(2 * t) + Math.sin(2 * t) / 2);
const euler = (_, x, h) => { const d = f(x); return [x[0] + h * d[0], x[1] + h * d[1]]; };

export default function (p) {
  const { COR } = p;
  p.piso(12, 24);
  const em = grafico(p, { canto: [-0.75, 0, REPOUSO - TETO + 0.16], largura: 3.7, altura: 2 * TETO, xs: [0, FIM], ys: [-TETO, TETO], nomes: ['3,15 s', ''] });
  p.linha(Array.from({ length: 121 }, (_, i) => em((i * FIM) / 120, exata((i * FIM) / 120))), COR.claro, 2);
  const metodos = [['exata', COR.claro], ['RK4', COR.turquesa, rk4], ['Euler', COR.laranja, euler]].map(([nome, cor, passo], i) => {
    const x = -3.1 + i * 0.85, m = mola(p, COR.apagado, 0.15), massa = p.caixote(0.5, 0.4, 0.32, cor);
    m.position.x = massa.position.x = x; p.rotulo(nome, [x, -0.5, 0], cor);
    const bolas = passo ? Array.from({ length: 64 }, () => p.bola(0.05, cor)) : [];
    return { passo, m, massa, bolas, linha: p.linha([], cor, passo === euler ? 3 : 2) };
  });

  const fora = p.rotulo('fora do quadro', [em(0.8 * FIM, 0)[0], 0, REPOUSO + TETO + 0.4], COR.vermelho);

  const h = p.faixa('Passo de tempo h', { min: 0.05, max: 0.6, passo: 0.05, valor: 0.45, unidade: 's', aoMudar: () => p.recomecar() });
  const lerE = p.leitura('Erro do Euler'), lerR = p.leitura('Erro do RK4'), lerF = p.leitura('Euler, a cada passo');

  p.inicio(() => {
    const passos = Math.floor(FIM / h.valor + 1e-9);
    for (const m of metodos) {
      if (!m.passo) continue;
      m.x = [[1, 0]];
      for (let n = 0; n < passos; n++) m.x.push(m.passo(f, m.x[n], h.valor));
    }
  });
  p.quadro((t) => {
    const n = Math.min(Math.floor(t / LENTO / h.valor + 1e-9), metodos[1].x.length - 1), agora = Math.min(t / LENTO, FIM);
    for (const { passo, m, massa, bolas, linha, x } of metodos) {
      const q = passo ? x[n][0] : exata(agora), z = Math.max(0.1, REPOUSO + Math.min(TETO, Math.max(-TETO, q)));
      m.scale.z = z; massa.position.z = z + 0.16;
      bolas.forEach((b, i) => { b.visible = i <= n; if (b.visible) b.position.set(...em(i * h.valor, x[i][0])); });
      if (passo) linha.pontos(x.slice(0, n + 1).map(([y], i) => em(i * h.valor, y)));
    }
    fora.visible = Math.abs(metodos[2].x[n][0]) > TETO;
    const erro = (i) => `${br(Math.abs(metodos[i].x[n][0] - exata(n * h.valor)), 4)} m`;
    lerR(erro(1)); lerE(erro(2));
    const fator = Math.hypot(1 - h.valor, 2 * h.valor); // |1 + hλ|, com λ = −1 ± 2j
    lerF(`× ${br(fator, 2)}${fator > 1.001 ? ' (cresce)' : ''}`);
  });
}
