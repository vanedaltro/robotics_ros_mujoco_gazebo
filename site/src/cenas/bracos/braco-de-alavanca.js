import { br } from '../palco.js';
import { braco2R, radianos } from './_comum.js';

export const descricao = 'Uma força de 10 newtons empurra a ponta de um braço de dois elos. A linha da força aparece tracejada, e a distância dela até cada junta é o braço de alavanca.';
export const dica = 'O torque de cada junta é 10 N vezes a distância até a linha tracejada. Aponte a força para uma junta e o torque dela some.';
export const opcoes = { plano: true, altura: 4.7, alvo: [0, 0, 0], proporcao: 1.2 };
export const estatica = true;

export const FORCA = 10;
/** Torque que a força causa em cada junta, J^T F. Elos de 1 m; ângulos em radianos. */
export function torques(a, b, f) {
  const F = [FORCA * Math.cos(f), FORCA * Math.sin(f)], c = [Math.cos(a), Math.sin(a)], e = [Math.cos(a + b), Math.sin(a + b)];
  return [(c[0] + e[0]) * F[1] - (c[1] + e[1]) * F[0], e[0] * F[1] - e[1] * F[0]];
}

export default function (p) {
  const { COR } = p, braco = braco2R(p, COR.risco, 1, 1, { espessura: 0.12 }); braco.rotation.x = Math.PI / 2;
  p.linha([[-2.6, 0.3, 0], [2.6, 0.3, 0]], COR.risco, 1.5);
  const acao = p.linha([], COR.laranja, 1.5, { tracejada: true }), forca = p.seta([0, 0, 0], [0, 0, 1], COR.laranja, 0.04), nomeF = p.rotulo('10 N', [0, 0, 0], COR.laranja);
  const juntas = [[COR.turquesa, 'ombro'], [COR.azul, 'cotovelo']].map(([cor, nome]) => ({ alavanca: p.linha([], cor, 5), nome: p.rotulo(nome, [0, 0, 0], cor), ponto: p.bola(0.09, cor) }));
  const muda = { aoMudar: atualizar };
  const a = p.faixa('Ombro a', { min: -90, max: 90, passo: 5, valor: 0, unidade: '°', ...muda }), b = p.faixa('Cotovelo b', { min: -150, max: 150, passo: 5, valor: 90, unidade: '°', ...muda }), f = p.faixa('Direção da força', { min: 0, max: 360, passo: 5, valor: 90, unidade: '°', ...muda });
  const lo = p.leitura('Torque no ombro'), lc = p.leitura('Torque no cotovelo'), ld = p.leitura('Alavancas');

  function atualizar() {
    const A = radianos(a.valor), B = radianos(b.valor), D = radianos(f.valor), c = [Math.cos(A), Math.sin(A)], e = [c[0] + Math.cos(A + B), c[1] + Math.sin(A + B)], u = [Math.cos(D), Math.sin(D)], t = torques(A, B, D);
    braco.postura(A, B); acao.pontos([[e[0] - 6 * u[0], 0.1, e[1] - 6 * u[1]], [e[0] + 6 * u[0], 0.1, e[1] + 6 * u[1]]]);
    forca.mover([e[0], -0.3, e[1]], [e[0] + 0.7 * u[0], -0.3, e[1] + 0.7 * u[1]]); nomeF.position.set(e[0] + 0.92 * u[0], -0.3, e[1] + 0.92 * u[1]);
    [[0, 0], c].forEach((j, i) => {
      const s = (j[0] - e[0]) * u[0] + (j[1] - e[1]) * u[1], pe = [e[0] + s * u[0], e[1] + s * u[1]], d = Math.hypot(pe[0] - j[0], pe[1] - j[1]);
      juntas[i].alavanca.pontos(d > 0.01 ? [[j[0], -0.25, j[1]], [pe[0], -0.25, pe[1]]] : []); juntas[i].ponto.position.set(j[0], -0.2, j[1]); juntas[i].nome.position.set(j[0], -0.3, j[1] - 0.27);
    });
    const limpo = (v) => br(Math.abs(v) < 0.005 ? 0 : v, 2); lo(`${limpo(t[0])} N·m`); lc(`${limpo(t[1])} N·m`); ld(`${br(Math.abs(t[0]) / FORCA, 2)} e ${br(Math.abs(t[1]) / FORCA, 2)} m`); p.desenhar();
  }
  atualizar();
}
