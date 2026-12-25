import { br } from '../palco.js';
import { grafico } from './_comum.js';

export const descricao = 'À esquerda, um sinal enrolado em volta de um ponto, com uma seta até o centro do desenho. À direita, o tamanho dessa seta para cada velocidade de enrolar, com picos em 3 e 7 Hz.';
export const dica = 'Varra a velocidade devagar. O desenho fica redondo, e a seta some, até você passar por 3 Hz. Há outro ritmo escondido: ache.';
export const opcoes = { plano: true, altura: 3.9, alvo: [0.15, 0, 0], proporcao: 1.75 };
export const estatica = true;

const T = 2, N = 800, CX = -1.75, FMAX = 10;
const sinal = (t) => Math.cos(2 * Math.PI * 3 * t) + 0.5 * Math.cos(2 * Math.PI * 7 * t);
const X = Array.from({ length: N }, (_, n) => sinal((n * T) / N));
/** Média do sinal enrolado: a conta da DFT, para qualquer frequência. */
function centro(f) { let re = 0, im = 0; X.forEach((x, n) => { const a = (-2 * Math.PI * f * n * T) / N; re += x * Math.cos(a); im += x * Math.sin(a); }); return [(2 * re) / N, (2 * im) / N]; }

export default function (p) {
  const { COR } = p;
  p.linha(Array.from({ length: 65 }, (_, i) => [CX + 1.5 * Math.cos((i * Math.PI) / 32), 0.1, 1.5 * Math.sin((i * Math.PI) / 32)]), COR.risco, 1);
  const fita = p.linha([], COR.turquesa, 2), seta = p.seta([CX, -0.2, 0], [CX + 1, -0.2, 0], COR.laranja, 0.035);
  p.bola(0.045, COR.claro).position.set(CX, -0.15, 0);
  const g = grafico(p, { em: [0.35, 0, -1.2], largura: 3, altura: 2.3, t: [0, FMAX], v: [0, 1.15] });
  g.curva(COR.apagado, 2).dados(Array.from({ length: 301 }, (_, i) => { const f = (FMAX * i) / 300; return [f, Math.hypot(...centro(f))]; }));
  for (let f = 0; f <= FMAX; f += 2) p.rotulo(`${f}`, [0.35 + (3 * f) / FMAX, 0, -1.42], COR.apagado);
  p.rotulo('velocidade de enrolar (Hz)', [1.85, 0, -1.7], COR.apagado); p.rotulo('tamanho da seta', [1.3, 0, 1.35], COR.laranja);
  const marca = g.marca(COR.laranja, 0.065);
  const f = p.faixa('Velocidade de enrolar', { min: 0, max: FMAX, passo: 0.1, valor: 2, unidade: 'Hz', aoMudar: mostrar });
  const lt = p.leitura('Tamanho da seta'), lv = p.leitura('Veredito');

  function mostrar() {
    const [re, im] = centro(f.valor), A = Math.hypot(re, im);
    fita.pontos(X.map((x, n) => { const a = (-2 * Math.PI * f.valor * n * T) / N; return [CX + x * Math.cos(a), 0, x * Math.sin(a)]; }));
    seta.mover([CX, -0.2, 0], [CX + re, -0.2, im]); seta.visible = A > 0.02; marca.em(f.valor, A);
    lt(br(A, 2)); lv(A > 0.45 ? 'tem esse ritmo' : A < 0.1 ? 'não tem' : 'quase, continue'); p.desenhar();
  }
  mostrar();
}
