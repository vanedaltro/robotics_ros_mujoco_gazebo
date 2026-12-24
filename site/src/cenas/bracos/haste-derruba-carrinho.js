import { br, rk4 } from '../palco.js';

export const descricao = 'Uma haste em pé sobre um carrinho livre tomba para a direita, e o carrinho recua para a esquerda. Uma linha vertical mostra que o centro de massa do conjunto só desce.';
export const dica = 'Ninguém empurra o conjunto de lado, então a bolinha amarela só pode descer. Deixe o carrinho pesado e veja quem passa a se mexer.';
export const opcoes = { camera: [0, -3.4, 0.95], alvo: [0, 0, 0.42], proporcao: 1.4 };

const m = 1, l = 0.5, I = (m * l * l) / 3, G = 9.81, ALTO = 0.24;
/** Carrinho com haste do capítulo: s, θ da vertical de cima e as duas velocidades. */
export const derivada = (M) => ([, th, , w]) => {
  const a = M + m, b = m * l * Math.cos(th), d = I + m * l * l, f = m * l * Math.sin(th) * w * w, g = m * G * l * Math.sin(th), det = a * d - b * b;
  return [0, w, (d * f - b * g) / det, (a * g - b * f) / det];
};
const completa = (M) => (x) => { const d = derivada(M)(x); d[0] = x[2]; return d; };
export const passo = (M, x, h) => rk4(completa(M), x, h);

export default function (p) {
  const { COR } = p; p.piso(8, 32);
  const carro = p.caixote(0.44, 0.3, 0.14, COR.turquesa), rodas = [-0.13, 0.13].map(() => p.roda(0.06, 0.34, COR.claro)), haste = p.caixote(0.05, 0.05, 2 * l, COR.laranja), pino = p.roda(0.035, 0.12, COR.claro);
  const centro = p.bola(0.045, COR.amarelo), linha = p.linha([], COR.amarelo, 1.5, { tracejada: true }), nome = p.rotulo('centro de massa', [0, 0, 0], COR.amarelo), partida = p.linha([], COR.risco, 2);
  const M = p.faixa('Massa do carrinho', { min: 0.5, max: 20, passo: 0.5, valor: 1, unidade: 'kg', aoMudar: () => p.recomecar() }), solta = p.faixa('Inclinação inicial', { min: 2, max: 45, passo: 1, valor: 5, unidade: '°', aoMudar: () => p.recomecar() });
  const lr = p.leitura('Carrinho recuou'), lc = p.leitura('Centro andou de lado'), lt = p.leitura('Tempo');
  let x, t, fim, x0;
  const cm = ([s, th]) => s + (m * l * Math.sin(th)) / (M.valor + m);
  p.inicio(() => { const a = (solta.valor * Math.PI) / 180; x = [0, a, 0, 0]; x0 = cm(x); t = fim = 0; });
  p.fisica(0.001, (h) => {
    if (x[1] >= Math.PI / 2) { fim += h; if (fim > 1.8) p.recomecar(); return; }
    x = passo(M.valor, x, h * 0.4); t += h * 0.4;
  });
  p.quadro(() => {
    const [s, th] = x, S = s - x0, c = cm(x) - x0, z = ALTO + (m * l * Math.cos(th)) / (M.valor + m);
    carro.position.set(S, 0, 0.13); rodas.forEach((r, i) => { r.position.set(S + (i ? 1 : -1) * 0.13, 0, 0.06); }); pino.position.set(S, -0.17, ALTO);
    haste.position.set(S + l * Math.sin(th), -0.2, ALTO + l * Math.cos(th)); haste.rotation.y = th;
    centro.position.set(c, -0.28, z); linha.pontos([[c, -0.28, 0], [c, -0.28, 1.05]]); nome.position.set(c - 0.42, -0.28, 1.0); partida.pontos([[-x0, -0.35, 0.005], [S, -0.35, 0.005]]);
    lr(`${br(-100 * s, 1)} cm`); lc(`${br(Math.abs(100 * c), 1)} cm`); lt(`${br(t, 2)} s`);
  });
}
