import { br } from '../palco.js';

export const descricao = 'Dois discos vistos de cima vêm um contra o outro, fora de alinhamento. Na batida, uma linha mostra a direção em que um empurra o outro. As setas são as velocidades.';
export const dica = 'Alinhe os dois e eles voltam pela mesma reta. Desalinhe até um passar ao largo. O momento total não muda em nenhum caso.';
export const opcoes = { plano: true, altura: 3.4, alvo: [0, 0, 0], proporcao: 1.7 };

const SOMA = 0.6, M = [1, 2], P1 = [-1.7, 0], V1 = [3, 0], V2 = [-1, 0], ANTES = 0.05, DEPOIS = 0.85, LENTO = 0.4;
const mais = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1]], esc = (a, b) => a[0] * b[0] + a[1] * b[1];
/** A batida do capítulo: instante, normal e velocidades depois. Sem batida, t é infinito. */
export function choque(desalinho, e) {
  const d = mais([0.8, desalinho], P1, -1), u = mais(V2, V1, -1), a = esc(u, u), b = 2 * esc(d, u), c = esc(d, d) - SOMA ** 2;
  if (b >= 0 || b * b < 4 * a * c) return { t: Infinity, n: [1, 0], depois: [V1, V2] };
  const t = (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a), n = mais(d, u, t).map((v) => v / SOMA), P = (-(1 + e) * esc(u, n)) / (1 / M[0] + 1 / M[1]);
  return { t, n, depois: [mais(V1, n, -P / M[0]), mais(V2, n, P / M[1])] };
}
export const energia = (vs) => vs.reduce((s, v, i) => s + (M[i] * esc(v, v)) / 2, 0);
export const momento = (vs) => mais([M[0] * vs[0][0], M[0] * vs[0][1]], vs[1], M[1]);

export default function (p) {
  const { COR, THREE } = p, discos = [COR.turquesa, COR.laranja].map((cor, i) => { const o = p.malha(new THREE.CylinderGeometry(SOMA / 2, SOMA / 2, 0.1, 48), cor); return { o, rastro: p.linha([], cor, 1.5, { tracejada: true }), seta: p.seta([0, 0, 0], [0, 0, 1], COR.claro, 0.025), nome: p.rotulo(`${M[i]} kg`) }; }), normal = p.linha([], COR.amarelo, 3);
  const muda = { aoMudar: () => p.recomecar() }, s = p.faixa('Desalinho', { min: 0, max: 0.8, passo: 0.02, valor: 0.28, unidade: 'm', ...muda }), e = p.faixa('Restituição e', { min: 0, max: 1, passo: 0.05, valor: 0.8, ...muda }), lt = p.leitura('Batem em'), lm = p.leitura('Momento depois'), le = p.leitura('Energia'); let t, r;
  p.inicio(() => { t = -ANTES; r = choque(s.valor, e.valor); const m = momento(r.depois).map((v) => br(Math.abs(v) < 0.005 ? 0 : v, 1)); lt(r.t < 9 ? `${br(r.t, 3)} s` : 'não batem'); lm(`(${m[0]}; ${m[1]}) kg·m/s`); le(`${br(energia([V1, V2]), 2)} para ${br(energia(r.depois), 2)} J`); });
  p.quadro((_, dt) => {
    const bate = Math.min(r.t, 0.6); t += dt * LENTO; if (t > bate + DEPOIS) t = -ANTES; const s0 = Math.max(0, t), foi = s0 > r.t, ini = [P1, [0.8, s.valor]], v0 = [V1, V2], pos = (i, q) => (q <= r.t ? mais(ini[i], v0[i], q) : mais(mais(ini[i], v0[i], r.t), r.depois[i], q - r.t));
    discos.forEach(({ o, rastro, seta, nome }, i) => { const c = pos(i, s0), v = foi ? r.depois[i] : v0[i]; o.position.set(c[0], 0, c[1]); rastro.pontos(s0 > 0.02 ? [ini[i], ...(foi ? [pos(i, r.t)] : []), c].map(([x, z]) => [x, 0.3, z]) : []); seta.mover([c[0], -0.3, c[1]], [c[0] + 0.25 * v[0], -0.3, c[1] + 0.25 * v[1]]); nome.position.set(c[0], -0.3, c[1] - 0.42); });
    const q = r.t < 9 && Math.abs(s0 - r.t) < 0.14 ? pos(0, r.t) : null; normal.pontos(q ? [[q[0] - 0.5 * r.n[0], -0.5, q[1] - 0.5 * r.n[1]], [q[0] + 1.1 * r.n[0], -0.5, q[1] + 1.1 * r.n[1]]] : []);
  });
}
