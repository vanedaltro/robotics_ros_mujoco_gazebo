import { br } from '../palco.js';
import { montarAviao } from './_comum.js';

export const descricao = 'Os cinco movimentos naturais do avião didático a 14 m/s, um de cada vez. Os ângulos estão ampliados e cada movimento tem a sua velocidade de filme.';
export const dica = 'Veja o período curto e depois a fugoide: um some antes de completar um ciclo, o outro ainda balança depois de meio minuto. No Dutch roll, repare que nariz e asas não andam juntos.';
export const opcoes = { camera: [1.5, -3.1, 1.1], alvo: [-0.35, 0, 0], proporcao: 1.45 };

const V = 14;
// Autovalor e autovetor do capítulo. Longitudinal: u, w, q, teta. Lateral: v, p, r, phi. Pares [real, imaginário].
export const MODOS = {
  curto: { nome: 'Período curto', raiz: [-7.9658, 5.988], u: [-0.0911, -0.0577], w: [0.9609, -1.6421], teta: [-0.0802, -0.0603], amplitude: 2.6, filme: 0.12, fim: 0.7, desloca: 4, passo: 3.5, quem: 'arfagem e ângulo de ataque' },
  fugoide: { nome: 'Fugoide', raiz: [-0.0638, 0.7074], u: [-2.7555, 13.2886], w: [0.1924, -0.735], teta: [1, 0], amplitude: 0.11, angulo: 2.5, filme: 3, fim: 40, desloca: 0.2, passo: 0.14, quem: 'velocidade e altura' },
  rolagem: { nome: 'Rolagem', raiz: [-18.638, 0], v: [0.0667, 0], r: [0.0395, 0], phi: [-0.0537, 0], amplitude: -9, filme: 0.05, fim: 0.3, quem: 'taxa de rolagem' },
  dutch: { nome: 'Dutch roll', raiz: [-3.3671, 6.8101], v: [0.5443, 1.9017], r: [1, 0], phi: [-0.0504, 0.0368], amplitude: 2.2, angulo: 1.5, filme: 0.25, fim: 1.9, desloca: 3, passo: 1.4, quem: 'guinada, derrapagem e rolagem' },
  espiral: { nome: 'Espiral', raiz: [-0.0648, 0], v: [0.9407, 0], r: [0.6224, 0], phi: [1, 0], amplitude: 0.14, angulo: 3, filme: 5, fim: 50, quem: 'inclinação e rumo' },
};
const vezes = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], sobre = (z, [c, d]) => vezes(z, [c / (c * c + d * d), -d / (c * c + d * d)]);
/** Parte real de coeficiente · e^(raiz·t), já com a amplitude do modo. */
const onda = (m, z, t) => { const [re, im] = m.raiz, e = m.amplitude * Math.exp(re * t); return e * (z[0] * Math.cos(im * t) - z[1] * Math.sin(im * t)); };
/** Ângulos em rad, desvio de altura e de leste em m, contados do voo reto final. */
export function estado(nome, t) {
  const m = MODOS[nome];
  if (m.teta) { const sobe = sobre([V * m.teta[0] - m.w[0], V * m.teta[1] - m.w[1]], m.raiz); return { teta: onda(m, m.teta, t), phi: 0, psi: 0, h: onda(m, sobe, t), leste: 0, u: onda(m, m.u, t) }; }
  const psi = sobre(m.r, m.raiz), leste = sobre([m.v[0] + V * psi[0], m.v[1] + V * psi[1]], m.raiz);
  return { teta: 0, phi: onda(m, m.phi, t), psi: onda(m, psi, t), h: 0, leste: onda(m, leste, t), u: 0 };
}

export default function (p) {
  const { COR } = p;
  const aviao = montarAviao(p), rasto = p.linha([], COR.turquesa, 3); aviao.grupo.rotation.order = 'ZYX';
  p.linha([[-3.4, 0, 0], [1.4, 0, 0]], COR.apagado, 1.5, { tracejada: true });
  const qual = p.escolha('Movimento', Object.entries(MODOS).map(([k, m]) => [k, m.nome]), { aoMudar: () => p.recomecar() });
  const lt = p.leitura('Tempo de voo'), lc = p.leitura('Cai a 37% em'), lp = p.leitura('Período'), lq = p.leitura('Quem se mexe');
  let t = 0;
  p.inicio(() => {
    const m = MODOS[qual.valor], tau = -1 / m.raiz[0]; t = 0;
    lc(`${br(tau, tau < 1 ? 2 : 1)} s`); lp(m.raiz[1] ? `${br((2 * Math.PI) / m.raiz[1], 2)} s` : 'não balança'); lq(m.quem);
  });
  p.quadro((_, dt) => {
    const m = MODOS[qual.valor]; t += Math.max(0, dt) * m.filme; if (t > m.fim + m.filme) t = 0;
    const agora = Math.min(t, m.fim), s = estado(qual.valor, agora), g = m.angulo ?? 1, k = m.desloca ?? 0;
    aviao.grupo.rotation.set(g * s.phi, -g * s.teta, -s.psi); aviao.grupo.position.set(0, -k * s.leste, k * s.h); aviao.helice.rotation.x += 12 * dt;
    const pontos = []; if (k) for (let i = 0; i <= 90; i++) { const antes = agora - (i / 90) * (3.2 / (m.passo * V)) * 3.5; if (antes < 0) break; const a = estado(qual.valor, antes), x = -(agora - antes) * V * m.passo * 0.3; if (x < -3.3) break; pontos.push([x, -k * a.leste, k * a.h]); }
    rasto.pontos(pontos); lt(`${br(agora, m.fim < 3 ? 2 : 0)} s`);
  });
}
