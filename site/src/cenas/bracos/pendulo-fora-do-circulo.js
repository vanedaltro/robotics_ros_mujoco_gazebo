import { br, limitar } from '../palco.js';
import { circulo } from './_comum.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'Dois pêndulos com a mesma haste de 1 metro. O laranja só segue a conta passo a passo, e a haste estica. O turquesa é posto de volta no círculo a cada passo. Um gráfico mostra a energia dos dois.';
export const dica = 'Olhe primeiro o comprimento: o turquesa ganha. Depois olhe a energia, que deveria ser uma reta: o turquesa perde. Diminua o passo e os dois melhoram.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0.95, 0, -0.32], proporcao: 1.75 };

const DURACAO = 4, PAUSA = 1.5;
/** O programa do capítulo. Cada item é [x, y, energia] depois de um passo de h segundos. */
export function pendulo(projetar, h) {
  let q = [0.8, -0.6], v = [0, 0]; const lista = [[...q, 9.81 * q[1]]];
  for (let k = Math.round(DURACAO / h); k > 0; k--) {
    const l = (-(v[0] ** 2 + v[1] ** 2) + 9.81 * q[1]) / (q[0] ** 2 + q[1] ** 2), a = [q[0] * l, -9.81 + q[1] * l];
    q = [q[0] + h * v[0], q[1] + h * v[1]]; v = [v[0] + h * a[0], v[1] + h * a[1]];
    if (projetar) { const n = Math.hypot(...q); q = [q[0] / n, q[1] / n]; const r = q[0] * v[0] + q[1] * v[1]; v = [v[0] - q[0] * r, v[1] - q[1] * r]; }
    lista.push([...q, (v[0] ** 2 + v[1] ** 2) / 2 + 9.81 * q[1]]);
  }
  return lista;
}
export const resumo = (lista) => { const e = lista.slice(1).map((i) => i[2]); return [Math.max(...lista.map(([x, y]) => Math.abs(Math.hypot(x, y) - 1))), Math.max(...e) - Math.min(...e)]; };

export default function (p) {
  const { COR } = p; p.bola(0.05, COR.claro); p.linha(circulo(1).slice(48).map(([x, y]) => [x, 0.3, y]), COR.apagado, 2, { tracejada: true }); p.rotulo('1 m', [0, 0, -1.17], COR.apagado);
  const E0 = -0.6 * 9.81, em = grafico(p, { canto: [1.5, 0, -1.15], largura: 1.65, altura: 1.7, xs: [0, DURACAO], ys: [-6, 6], nomes: ['4 s', 'energia a mais'] });
  const lados = [[false, COR.laranja, 0.1], [true, COR.turquesa, -0.1]].map(([projetar, cor, y]) => ({ projetar, y, haste: p.linha([], cor, 4), bola: p.bola(0.075, cor), curva: p.linha([], cor, 3) }));
  const passo = p.faixa('Passo da conta', { min: 2, max: 20, passo: 1, valor: 8, unidade: 'ms', aoMudar: () => p.recomecar() }), lh = p.leitura('Haste laranja agora'), le = p.leitura('Energia que variou, laranja'), lt = p.leitura('Energia que variou, turquesa');
  let t; p.inicio(() => { t = 0; lados.forEach((l) => { l.dados = pendulo(l.projetar, passo.valor / 1000); }); le(`${br(resumo(lados[0].dados)[1], 2)} J`); lt(`${br(resumo(lados[1].dados)[1], 2)} J`); });
  p.quadro((_, dt) => {
    t += dt; if (t > DURACAO + PAUSA) t = 0; const h = passo.valor / 1000;
    lados.forEach(({ dados, y, haste, bola, curva }) => {
      const k = limitar(Math.floor(t / h), 0, dados.length - 1), [x, z] = dados[k], salto = Math.max(1, Math.round(0.02 / h)); haste.pontos([[0, y, 0], [x, y, z]]); bola.position.set(x, y - 0.1, z);
      curva.pontos(dados.slice(0, k + 1).filter((_, i) => i % salto === 0).map((d, i) => em(i * salto * h, d[2] - E0)));
    });
    const d = lados[0].dados[limitar(Math.floor(t / h), 0, lados[0].dados.length - 1)]; lh(`${br(100 * Math.hypot(d[0], d[1]), 1)} cm`);
  });
}
