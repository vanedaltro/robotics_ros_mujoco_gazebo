import { br } from '../palco.js';
import { rad } from './_comum.js';

export const descricao = 'Um plano com vinte e quatro pontos soltos em volta do centro, cada um deixando um rastro. Conforme a matriz, eles voltam para o centro, fogem ou dão voltas. As linhas tracejadas são os autovetores.';
export const dica = 'Troque a matriz e veja o destino mudar. Depois ponha o ponto laranja em cima de uma linha tracejada, em 0° ou em 135°: ele não sai dela.';
export const opcoes = { plano: true, altura: 6.8, alvo: [0, 0, 0], proporcao: 1 };

// Autovalores e direções escritos à mão: são os do capítulo.
export const CASOS = [
  { nome: 'os dois negativos', m: [-1, 2, 0, -3], valores: '−1 e −3', dirs: [0, 135], fim: 'volta para o centro' },
  { nome: 'um positivo', m: [0.6, -1.6, 0, -1], valores: '+0,6 e −1', dirs: [0, 45], fim: 'vai embora' },
  { nome: 'a que balança', m: [-0.25, -2, 2, -0.25], valores: '−0,25 ± 2i', dirs: [], fim: 'dá voltas até parar' },
];
/** Um passo exato o bastante de ẋ = Ax: Taylor de quarta ordem. */
export function andar([a, b, c, d], [x, y], h) {
  let u = x, v = y, sx = x, sy = y;
  for (let k = 1; k <= 4; k++) { [u, v] = [((a * u + b * v) * h) / k, ((c * u + d * v) * h) / k]; sx += u; sy += v; }
  return [sx, sy];
}

export default function (p) {
  const { COR } = p, R = 2.8, N = 24, FIM = 6, fora = ([x, y]) => Math.abs(x) > 3.3 || Math.abs(y) > 3.3;
  p.linha([[-3.3, 0.1, 0], [3.3, 0.1, 0]], COR.risco, 1.5); p.linha([[0, 0.1, -3.3], [0, 0.1, 3.3]], COR.risco, 1.5);
  const guias = [0, 1].map((k) => p.linha([], k ? COR.azul : COR.amarelo, 2.5, { tracejada: true }));
  const soltos = Array.from({ length: N }, () => ({ rastro: p.linha([], COR.turquesa, 1.3), bola: p.bola(0.05, COR.turquesa) }));
  const meu = { rastro: p.linha([], COR.laranja, 4), bola: p.bola(0.1, COR.laranja) };

  let qual = 0, t;
  const onde = p.faixa('Solte o ponto laranja em', { min: 0, max: 360, passo: 1, valor: 90, unidade: '°', aoMudar: () => p.recomecar() });
  const troca = p.botao(`Matriz: ${CASOS[0].nome}`, () => { qual = (qual + 1) % CASOS.length; troca.textContent = `Matriz: ${CASOS[qual].nome}`; p.recomecar(); }, { destaque: true });
  const la = p.leitura('Autovalores'), lt = p.leitura('Tempo'), ld = p.leitura('Distância do centro'), lf = p.leitura('Destino');
  const partir = (s, graus, raio) => { s.x = [raio * Math.cos(rad(graus)), raio * Math.sin(rad(graus))]; s.trilha = [[s.x[0], 0, s.x[1]]]; };
  function mostrar() {
    for (const s of [...soltos, meu]) { s.rastro.pontos(s.trilha); s.bola.visible = !fora(s.x); s.bola.position.set(s.x[0], s === meu ? -0.1 : 0, s.x[1]); }
    lt(`${br(t, 1)} s`); ld(br(Math.hypot(...meu.x), 2));
  }
  p.inicio(() => {
    const { dirs, valores, fim } = CASOS[qual], raio = qual === 1 ? 1.2 : R; t = 0;
    guias.forEach((g, k) => { const a = rad(dirs[k] ?? 0), c = 3.6 * Math.cos(a), s = 3.6 * Math.sin(a); g.pontos(k in dirs ? [[-c, 0.05, -s], [c, 0.05, s]] : []); });
    soltos.forEach((s, k) => partir(s, (360 * (k + 0.5)) / N, raio)); partir(meu, onde.valor, raio); la(valores); lf(fim); mostrar();
  });
  p.fisica(0.02, () => {
    if (t >= FIM || p.tempo < 0.5) return;
    t += 0.02;
    for (const s of [...soltos, meu]) if (!fora(s.x)) { s.x = andar(CASOS[qual].m, s.x, 0.02); s.trilha.push([s.x[0], s === meu ? -0.05 : 0, s.x[1]]); }
  });
  p.quadro((_, dt) => { if (dt > 0) mostrar(); });
}
