import { br } from '../palco.js';
import { braco2R, radianos } from './_comum.js';

export const descricao = 'Um braço de dois elos pendurado. Na ida, setas mostram a aceleração que cada massa precisa ter. Na volta, setas mostram a força em cada junta, somada da ponta para a base.';
export const dica = 'Veja a ida, troque para a volta e compare. Depois aumente o ritmo: ninguém acelera as juntas, e o torque muda mesmo assim.';
export const opcoes = { plano: true, altura: 4, alvo: [0.35, 0, -0.35], proporcao: 1.15 };
export const estatica = true;

const G = 9.81, ESCALA = 0.055; // m de seta por newton (ou por m/s²: as massas são de 1 kg)
const mais = (a, b) => [a[0] + b[0], a[1] + b[1]], vezes = (k, a) => [k * a[0], k * a[1]], cruz = (r, f) => r[0] * f[1] - r[1] * f[0];
/** O vai e volta do capítulo com as juntas a velocidade constante. Devolve acelerações, forças e torques. */
export function newtonEuler(a, b, va, vb, g = G) {
  const hastes = [a, a + b].map((t) => [Math.sin(t), -Math.cos(t)]), giros = [va, va + vb], aceleracoes = []; let base = [0, g];
  hastes.forEach((h, i) => { base = mais(base, vezes(-(giros[i] ** 2), h)); aceleracoes.push(base); });
  const forcas = [], torques = []; let f = [0, 0], m = 0;
  for (const i of [1, 0]) { f = mais(f, aceleracoes[i]); m += cruz(hastes[i], f); forcas[i] = f; torques[i] = m; }
  return { hastes, aceleracoes, forcas, torques };
}

export default function (p) {
  const { COR } = p, braco = braco2R(p, COR.risco, 1, 1, { espessura: 0.1 }); braco.rotation.x = Math.PI / 2; p.caixote(0.9, 0.3, 0.07, COR.apagado).position.set(0, 0.3, 0.13);
  const massas = [0, 1].map(() => p.bola(0.13, COR.claro)), setas = [0, 1].map(() => p.seta([0, 0, 0], [0, 0, 1], COR.laranja, 0.035)), nomes = [0, 1].map(() => p.rotulo('')), ordem = p.rotulo('', [-1.25, 0, 1.35]); nomes[0].center.set(1, 0.5); nomes[1].center.set(0, 0.5);
  const muda = { aoMudar: atualizar };
  const etapa = p.escolha('Etapa', [['ida', 'Ida: acelerações'], ['volta', 'Volta: forças']], muda);
  const a = p.faixa('Ombro a', { min: -90, max: 90, passo: 5, valor: 0, unidade: '°', ...muda }), b = p.faixa('Cotovelo b', { min: -150, max: 150, passo: 5, valor: 90, unidade: '°', ...muda }), ritmo = p.faixa('Giro do ombro', { min: 0, max: 2.5, passo: 0.1, valor: 0, unidade: 'rad/s', ...muda });
  const lv = p.leitura('Giro do cotovelo'), lo = p.leitura('Torque no ombro'), lc = p.leitura('Torque no cotovelo');

  function atualizar() {
    const A = radianos(a.valor), B = radianos(b.valor), vb = 0.6 * ritmo.valor, r = newtonEuler(A, B, ritmo.valor, vb), ida = etapa.valor === 'ida', p1 = r.hastes[0], p2 = mais(p1, r.hastes[1]);
    braco.postura(A - Math.PI / 2, B); [p1, p2].forEach((m, i) => massas[i].position.set(m[0], -0.05, m[1]));
    (ida ? [p1, p2] : [[0, 0], p1]).forEach((o, i) => {
      const v = ida ? r.aceleracoes[i] : r.forcas[i], fim = mais(o, vezes(ESCALA, v)); setas[i].mover([o[0], -0.3, o[1]], [fim[0], -0.3, fim[1]]);
      setas[i].children.forEach((m) => m.material.color.set(ida ? COR.laranja : COR.turquesa)); nomes[i].texto(`${br(Math.hypot(...v), 2)} ${ida ? 'm/s²' : 'N'}`); nomes[i].position.set(fim[0] + (i ? 0.08 : -0.08), -0.3, fim[1] + 0.12);
    });
    ordem.texto(ida ? '1º ombro, 2º ponta' : '1º cotovelo, 2º ombro'); const limpo = (v) => br(Math.abs(v) < 0.005 ? 0 : v, 2);
    lv(`${br(vb, 2)} rad/s`); lo(`${limpo(r.torques[0])} N·m`); lc(`${limpo(r.torques[1])} N·m`); p.desenhar();
  }
  atualizar();
}
