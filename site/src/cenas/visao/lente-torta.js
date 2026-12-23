import { br } from '../palco.js';
import { CX, CY, F, LARGURA, ALTURA } from './_comum.js';

export const descricao = 'Uma grade reta vista por uma lente que entorta. A grade apagada é a cena sem distorção; a turquesa é a foto, com as linhas curvas perto das bordas.';
export const dica = 'O centro quase não se mexe; quem sofre é a borda. Depois aumente as voltas da correção: cada volta chuta, confere e chega mais perto da grade reta.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0] };
export const estatica = true;

const fator = (x, y, k1, k2) => { const r2 = x * x + y * y; return 1 + k1 * r2 + k2 * r2 * r2; };
/** Entorta o pixel e depois tenta desfazer, com tantas voltas de correção. */
export function pelaLente(u, v, k1, k2, voltas) {
  const x = (u - CX) / F, y = (v - CY) / F, k = fator(x, y, k1, k2), xt = x * k, yt = y * k;
  let a = xt, b = yt;
  for (let i = 0; i < voltas; i++) { const q = fator(a, b, k1, k2); a = xt / q; b = yt / q; }
  return [CX + F * a, CY + F * b];
}

export default function (p) {
  const { COR } = p, cena = ([u, v], y = 0) => [(u - CX) / 200, y, (CY - v) / 200], faixas = [];
  for (let u = 0; u <= LARGURA; u += 80) faixas.push(Array.from({ length: 25 }, (_, i) => [u, (ALTURA * i) / 24]));
  for (let v = 0; v <= ALTURA; v += 80) faixas.push(Array.from({ length: 33 }, (_, i) => [(LARGURA * i) / 32, v]));
  faixas.forEach((g) => p.linha([cena(g[0], 0.1), cena(g.at(-1), 0.1)], COR.risco, 1.3));
  const tortas = faixas.map(() => p.linha([], COR.turquesa, 2.6)), erro = p.linha([], COR.laranja, 5);

  const k1 = p.faixa('k₁', { min: -0.35, max: 0.25, passo: 0.01, valor: -0.25, aoMudar: atualizar });
  const k2 = p.faixa('k₂', { min: 0, max: 0.2, passo: 0.01, valor: 0.08, aoMudar: atualizar });
  const voltas = p.faixa('Voltas da correção', { min: 0, max: 8, passo: 1, valor: 0, aoMudar: atualizar });
  const lc = p.leitura('Erro no canto'), lm = p.leitura('Erro a 100 px do centro');

  function atualizar() {
    const passa = ([u, v]) => pelaLente(u, v, k1.valor, k2.valor, voltas.valor), px = (q) => { const [u, v] = passa(q), e = Math.hypot(u - q[0], v - q[1]); return `${br(e, e < 0.95 ? 2 : 1)} px`; };
    tortas.forEach((l, i) => l.pontos(faixas[i].map((q) => cena(passa(q)))));
    const canto = [LARGURA, ALTURA], foi = passa(canto); erro.pontos(Math.hypot(foi[0] - canto[0], foi[1] - canto[1]) > 1 ? [cena(canto, -0.1), cena(foi, -0.1)] : []);
    lc(px(canto)); lm(px([CX + 100, CY])); p.desenhar();
  }
  atualizar();
}
