import { br, rk4 } from '../palco.js';
import { grafico, mola } from './_comum.js';

export const descricao = 'Uma massa presa a uma mola recebe uma força pequena que vai e vem. Embaixo, à esquerda, o movimento no tempo; à direita, o tamanho final do balanço para cada ritmo de empurrão, com um pico no ritmo natural.';
export const dica = 'Mude só o ritmo. Em 1 rad/s quase nada, em 2 a mesma força balança dez vezes mais, em 4 menos ainda. Depois aumente o amortecimento e veja o pico murchar.';
export const opcoes = { plano: true, altura: 6.4, alvo: [0, 0, 0] };

const M = 2, K = 8, F0 = 1, RAPIDO = 4, JANELA = 40; // kg, N/m, N, ritmo do relógio, s
const PAREDE = -3.9, MEIO = 0;

export default function (p) {
  const { COR } = p;
  const amplitude = (w, b) => F0 / Math.hypot(K - M * w * w, b * w);
  const parede = p.caixote(0.15, 0.3, 1.3, COR.apagado); parede.position.set(PAREDE, 0, 1.95);
  p.linha([[PAREDE, 0, 1.45], [3.2, 0, 1.45]], COR.apagado, 2); p.linha([[MEIO, 0.4, 1.3], [MEIO, 0.4, 2.7]], COR.risco, 2, { tracejada: true });
  const fio = mola(p, COR.claro, 0.18, 10); fio.rotation.y = Math.PI / 2; fio.position.set(PAREDE, 0, 1.85);
  const massa = p.caixote(0.8, 0.4, 0.8, COR.turquesa), forca = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.05), nome = p.rotulo('força de 1 N', [0, 0, 2.95], COR.laranja);

  const tempo = grafico(p, { canto: [-4.6, 0, -2.5], largura: 4.6, altura: 2.8, titulo: 0, xs: [0, JANELA], ys: [-1.45, 1.45], nomes: ['', 'posição no tempo (m)'] });
  const curva = grafico(p, { canto: [0.9, 0, -2.2], largura: 3.7, altura: 2.5, titulo: 0, xs: [0, 4], ys: [0, 1.45], nomes: ['', 'balanço final (m)'] });
  for (const w of [1, 2, 3, 4]) p.rotulo(String(w), [curva(w, 0)[0], 0, -2.42]); p.rotulo('ritmo (rad/s)', [2.75, 0, -2.9]);
  const riscoT = p.linha([], COR.turquesa, 2.5), pico = p.linha([], COR.claro, 3), marca = p.bola(0.12, COR.laranja), prumo = p.linha([], COR.laranja, 1.5);

  let x, v, t, hist, conta, feito;
  const zerar = () => { x = v = t = conta = 0; hist = [[0, 0]]; feito = false; };
  const w = p.faixa('Ritmo do empurrão', { min: 0, max: 4, passo: 0.1, valor: 2, unidade: 'rad/s', aoMudar: zerar });
  const b = p.faixa('Amortecimento', { min: 0.4, max: 4, passo: 0.1, valor: 0.4, unidade: 'N·s/m', aoMudar: zerar });
  const lerA = p.leitura('Balanço agora'), lerF = p.leitura('Balanço final'), lerV = p.leitura('Comparado à força parada');
  p.inicio(zerar);

  p.fisica(0.0025, (h) => {
    h *= RAPIDO;
    [x, v, t] = rk4(([a, c, s]) => [c, (F0 * Math.cos(w.valor * s) - b.valor * c - K * a) / M, 1], [x, v, t], h);
    if (++conta % 10 === 0) { hist.push([t, x]); while (hist[0][0] < t - JANELA) hist.shift(); }
  });
  p.quadro(() => {
    const X = MEIO + 1.5 * x, F = F0 * Math.cos(w.valor * t), A = amplitude(w.valor, b.valor);
    massa.position.set(X, 0, 1.85); fio.scale.z = X - 0.4 - PAREDE;
    forca.mover([X, -0.4, 2.6], [X + 0.9 * F, -0.4, 2.6]); nome.position.x = X;
    const t0 = Math.max(0, t - JANELA); riscoT.pontos(hist.map(([s, y]) => tempo(s - t0, y)));
    if (!feito) { feito = true; pico.pontos(Array.from({ length: 121 }, (_, i) => curva(i / 30, amplitude(i / 30, b.valor)))); }
    marca.position.set(...curva(w.valor, A)); prumo.pontos([curva(w.valor, 0), curva(w.valor, A)]);
    // O balanço agora é o maior desvio na última volta do empurrão.
    const volta = w.valor > 0.15 ? (2 * Math.PI) / w.valor : JANELA, ultimos = hist.filter(([s]) => s > t - volta);
    lerA(`${br(Math.max(0, ...ultimos.map(([, y]) => Math.abs(y))), 2)} m`); lerF(`${br(A, 3)} m`); lerV(`${br(A * K, 1)} vezes`);
  });
}
