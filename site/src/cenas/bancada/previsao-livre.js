import { br } from '../palco.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'Velocidade medida de um motor durante 8 segundos e a previsão de um modelo por cima. A previsão pode espiar cada medição ou seguir sozinha.';
export const dica = 'O modelo começa com tau de 0,20 s, 40% errado, e parece colado nos dados. Troque para a previsão livre e veja quem ele é. Depois ache o tau e o K certos.';
export const opcoes = { plano: true, altura: 3.7, alvo: [0, 0, 0], proporcao: 1.65 };
export const estatica = true;

const H = 0.01, N = 800, K_REAL = 18, TAU_REAL = 0.14, RUIDO = 0.06;
/** A bancada virtual do capítulo, só com as ondas do teste. O sorteio do ruído é outro. */
export function bancada() {
  let s = 76; const sorteio = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 2 ** 32; }, normal = () => Math.sqrt(-2 * Math.log(sorteio())) * Math.cos(2 * Math.PI * sorteio());
  const u = Array.from({ length: N }, (_, k) => { const t = 12 + k * H; return 0.65 * Math.sin(2.3 * t) + 0.18 * Math.cos(8 * t); }), a = Math.exp(-H / TAU_REAL), w = [0];
  for (let k = 0; k < N - 1; k++) w.push(a * w[k] + (1 - a) * K_REAL * u[k]);
  return { u, y: w.map((v) => v + RUIDO * normal()) };
}
export function prever({ u, y }, K, tau, livre) {
  const a = Math.exp(-H / tau), q = [y[0]]; for (let k = 0; k < N - 1; k++) q.push(a * (livre ? q[k] : y[k]) + (1 - a) * K * u[k]);
  return { q, rmse: Math.sqrt(q.reduce((s, v, k) => s + (v - y[k]) ** 2, 0) / N) };
}

export default function (p) {
  const { COR } = p, dados = bancada(), em = grafico(p, { canto: [-2.3, 0, -1.35], largura: 4.9, altura: 2.7, xs: [0, 8], ys: [-16, 16], nomes: ['', ''] });
  [-10, 0, 10].forEach((v) => { const [x, y, z] = em(0, v); p.rotulo(br(v, 0), [x - 0.22, y, z], COR.apagado); }); [2, 4, 6, 8].forEach((t) => { const [x, y, z] = em(t, -16); p.rotulo(`${t} s`, [x, y, z - 0.2], COR.apagado); });
  p.rotulo('medido (rad/s)', [-1.2, 0, 1.55], COR.laranja); p.rotulo('previsto', [1.2, 0, 1.55], COR.turquesa);
  p.linha(dados.y.map((v, k) => em(k * H, v)), COR.laranja, 5); const curva = p.linha([], COR.turquesa, 2.5);
  const modo = p.escolha('A previsão', [['passo', 'espia cada medição'], ['livre', 'anda sozinha']], { aoMudar: mostrar }), tau = p.faixa('tau do modelo', { min: 0.05, max: 0.3, passo: 0.01, valor: 0.2, unidade: 's', aoMudar: mostrar }), K = p.faixa('K do modelo', { min: 12, max: 24, passo: 0.5, valor: 18, unidade: 'rad/s', aoMudar: mostrar });
  const le = p.leitura('Erro típico'), lr = p.leitura('Só o ruído daria');
  function mostrar() { const { q, rmse } = prever(dados, K.valor, tau.valor, modo.valor === 'livre'); curva.pontos(q.filter((_, k) => k % 2 === 0).map((v, k) => em(2 * k * H, v))); le(`${br(rmse, 3)} rad/s`); lr(`${br(RUIDO, 3)} rad/s`); p.desenhar(); }
  mostrar();
}
