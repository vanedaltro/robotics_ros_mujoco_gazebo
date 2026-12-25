import { br } from '../palco.js';

export const descricao = 'A tensão da bateria cai e volta, tremendo. Com um limite só, a decisão de carregar liga e desliga muitas vezes. Com dois limites separados, ela troca uma vez para cada lado.';
export const dica = 'Comece com folga zero e conte as trocas. Aumente a folga até o robô parar de mudar de ideia. Depois aumente o tremor.';
export const opcoes = { plano: true, altura: 3.4, alvo: [0, 0, 0], proporcao: 1.7 };
export const estatica = true;

const N = 400, T = 20, BASE = 11; // amostras, s, V
// Tremor fixo, de −1 a 1, para a comparação ser sempre com a mesma medida.
const treme = Array.from({ length: N }, (_, k) => { const s = Math.sin((k + 1) * 127.1) * 43758.5453; return 2 * (s - Math.floor(s)) - 1; });

export default function (p) {
  const { COR } = p, X = (k) => -2.05 + (4.45 * k) / (N - 1), Y = (v) => 0.15 + (v - 11) * 1.15, Z = (l) => (l ? -1.05 : -1.4);
  const faixa = p.linha([], COR.laranja, 2, { tracejada: true }), cima = p.linha([], COR.laranja, 2, { tracejada: true }), sinal = p.linha([], COR.turquesa, 2.5), decide = p.linha([], COR.amarelo, 3);
  const ra = p.rotulo('vai carregar', [0, 0, 0], COR.laranja), rb = p.rotulo('volta a trabalhar', [0, 0, 0], COR.laranja); p.rotulo('tensão', [0.17, 0, 1.45], COR.turquesa); p.rotulo('carregar', [-2.3, 0, -1.05], COR.amarelo); p.rotulo('trabalhar', [-2.3, 0, -1.4], COR.amarelo);
  const folga = p.faixa('Folga entre os limites', { min: 0, max: 0.8, passo: 0.05, valor: 0, unidade: 'V', aoMudar: mostrar }), tremor = p.faixa('Tremor da medida', { min: 0, max: 0.4, passo: 0.05, valor: 0.2, unidade: 'V', aoMudar: mostrar }), lt = p.leitura('Mudou de ideia'), ls = p.leitura('Folga e tremor');
  function mostrar() {
    const v = treme.map((r, k) => 11.35 + 0.75 * Math.cos((2 * Math.PI * k) / N) + tremor.valor * r); let c = false, n = 0; const d = v.map((x) => { const novo = c ? x < BASE + folga.valor : x < BASE; if (novo !== c) { n++; c = novo; } return c; });
    sinal.pontos(v.map((x, k) => [X(k), 0, Y(x)])); decide.pontos(d.flatMap((l, k) => (k && l !== d[k - 1] ? [[X(k), 0, Z(!l)], [X(k), 0, Z(l)]] : [[X(k), 0, Z(l)]])));
    faixa.pontos([[X(0), 0.1, Y(BASE)], [X(N - 1), 0.1, Y(BASE)]]); cima.pontos([[X(0), 0.1, Y(BASE + folga.valor)], [X(N - 1), 0.1, Y(BASE + folga.valor)]]); ra.position.set(-1.6, 0, Y(BASE) - 0.17); rb.position.set(0.17, 0, Y(BASE + folga.valor) + 0.16); rb.visible = folga.valor > 0;
    lt(`${n} vezes em ${T} s`); ls(folga.valor > 2 * tremor.valor ? 'folga maior: firme' : `folga ${br(folga.valor, 2)} V, tremor total ${br(2 * tremor.valor, 1)} V`); p.desenhar();
  }
  mostrar();
}
