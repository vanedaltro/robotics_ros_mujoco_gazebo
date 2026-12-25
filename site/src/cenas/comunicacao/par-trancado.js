import { etiqueta } from '../embarcado/_comum.js';

export const descricao = 'Em cima, as tensões dos dois fios do CAN com o barulho de um motor. Embaixo, a diferença entre elas, que é o que o chip lê. Quando o barulho entra igual nos dois, a diferença continua limpa.';
export const dica = 'Aumente o barulho: os fios ficam horríveis e a diferença não liga. Depois separe os fios, para o barulho entrar mais em um que no outro.';
export const opcoes = { plano: true, altura: 4.2, alvo: [0, 0, 0], proporcao: 1.7 };
export const estatica = true;

const DADOS = [0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0], N = 12 * 24;
// Barulho fixo, de −1 a 1: picos de motor somados a um ronco.
const ruido = Array.from({ length: N }, (_, k) => { const s = Math.sin((k + 1) * 75.891) * 43758.5453, r = 2 * (s - Math.floor(s)) - 1; return 0.45 * Math.sin(k / 9) + 0.55 * r * (Math.sin(k / 23) > 0 ? 1 : 0.25); });

export default function (p) {
  const { COR } = p, x = (k) => -2.5 + (5.5 * k) / (N - 1), za = (v) => 0.75 + (v - 2.5) * 0.16, zb = (v) => -1.5 + v * 0.27, corta = (v, a, b) => Math.max(a, Math.min(b, v));
  const h = p.linha([], COR.laranja, 2), l = p.linha([], COR.azul, 2), d = p.linha([], COR.turquesa, 3); p.linha([[x(0), 0.1, zb(0.9)], [x(N - 1), 0.1, zb(0.9)]], COR.apagado, 1.5, { tracejada: true });
  etiqueta(p, 'CAN_H', [-3.45, 0, 1.0], COR.laranja); etiqueta(p, 'CAN_L', [-3.45, 0, 0.5], COR.azul); etiqueta(p, 'H − L', [-3.45, 0, -1.2], COR.turquesa); const lidos = DADOS.map((_, k) => p.rotulo('', [x(24 * k + 12), 0, -0.55]));
  const b = p.faixa('Barulho do motor', { min: 0, max: 6, passo: 0.5, valor: 2, unidade: 'V', aoMudar: mostrar }), s = p.faixa('Barulho que entra em um fio só', { min: 0, max: 100, passo: 5, valor: 0, unidade: '%', aoMudar: mostrar }), l1 = p.leitura('Bits errados, pela diferença'), l2 = p.leitura('Bits errados, com um fio só');
  function mostrar() {
    const H = [], Lw = [], Df = []; for (let k = 0; k < N; k++) { const dom = DADOS[Math.floor(k / 24)] === 0, n = b.valor * ruido[k]; H.push((dom ? 3.5 : 2.5) + n); Lw.push((dom ? 1.5 : 2.5) + n * (1 - s.valor / 100)); Df.push(H[k] - Lw[k]); }
    h.pontos(H.map((v, k) => [x(k), 0, za(corta(v, -4, 9))])); l.pontos(Lw.map((v, k) => [x(k), 0, za(corta(v, -4, 9))])); d.pontos(Df.map((v, k) => [x(k), 0, zb(corta(v, -1.6, 3.4))]));
    // O chip olha um ponto, a três quartos do bit.
    let e1 = 0, e2 = 0; DADOS.forEach((bit, k) => { const i = 24 * k + 18, le = Df[i] > 0.9 ? 0 : 1, so = H[i] > 3 ? 0 : 1; if (le !== bit) e1++; if (so !== bit) e2++; lidos[k].texto(`${le}`); lidos[k].element.style.color = le === bit ? '#2ec4b6' : '#ef5b5b'; });
    l1(`${e1} de 12`); l2(`${e2} de 12`); p.desenhar();
  }
  mostrar();
}
