import { br, rk4 } from '../palco.js';
import { GRAU, montarAviao } from './_comum.js';

export const descricao = 'Um avião preso pelo centro de massa em um túnel de vento, livre para girar. Você mexe no profundor, no aileron e no leme e vê para onde ele vai.';
export const dica = 'O avião está preso só pelo centro, com ar a 14 m/s. O profundor escolhe um ângulo e para; o aileron faz rolar sem parar. As setas são a força em cada plaquinha.';
export const opcoes = { camera: [-2.3, -2.1, 1.5], alvo: [-0.05, 0, 0] };

const V = 14, S = 0.55, B = 2, C = 0.275, QS = 0.5 * 1.225 * V * V * S, I = [0.28, 0.32, 0.5];

/** Momentos do capítulo, nos eixos da aviação (x no nariz, y na asa direita, z para baixo). */
export function momentos(alfa, beta, [p, q, r], [prof, ail, leme]) {
  const [P, Q, Y] = [(p * B) / (2 * V), (q * C) / (2 * V), (r * B) / (2 * V)];
  return [QS * B * (-0.12 * beta - 0.55 * P + 0.12 * Y + 0.17 * ail + 0.03 * leme), QS * C * (0.04 - 0.9 * alfa - 8 * Q - 1.1 * prof),
    QS * B * (0.18 * beta - 0.04 * P - 0.28 * Y + 0.02 * ail - 0.12 * leme)];
}
export const derivada = (comando) => ([phi, theta, psi, p, q, r]) => {
  const [cf, sf, ct, st, cp, sp] = [Math.cos(phi), Math.sin(phi), Math.cos(theta), Math.sin(theta), Math.cos(psi), Math.sin(psi)];
  // O ar vem do norte: a velocidade no ar, vista do corpo, é a primeira linha de R vezes V.
  const u = cp * ct, v = cp * st * sf - sp * cf, w = cp * st * cf + sp * sf;
  const M = momentos(Math.atan2(w, u), Math.asin(v), [p, q, r], comando), g = (sf * q + cf * r) / ct;
  return [p + st * g, cf * q - sf * r, g, (M[0] - q * r * (I[2] - I[1])) / I[0], (M[1] - p * r * (I[0] - I[2])) / I[1], (M[2] - p * q * (I[1] - I[0])) / I[2]];
};

export default function (p) {
  const { THREE, COR } = p;
  const aviao = montarAviao(p); aviao.grupo.rotation.order = 'ZYX';
  const haste = p.malha(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 16), COR.apagado); haste.rotation.x = Math.PI / 2; haste.position.z = -0.5;
  p.piso(6, 24).position.z = -0.95;
  // Riscos de ar passando para trás.
  const ar = Array.from({ length: 46 }, () => [Math.random() * 5 - 2.5, Math.random() * 3 - 1.5, Math.random() * 1.7 - 0.8]), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ar.length * 6), 3));
  p.adicionar(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: COR.azul, transparent: true, opacity: 0.45 }))).frustumCulled = false;
  const setas = [0, 1, 2, 3].map(() => { const s = p.seta([0, 0, 0], [0, 0, 1], COR.laranja, 0.014); aviao.grupo.add(s); return s; });
  const faixa = (nome, valor) => p.faixa(nome, { min: -8, max: 8, passo: 0.5, valor, casas: 1, unidade: '°' });
  const profundor = faixa('Profundor', 0), aileron = faixa('Aileron', 5), leme = faixa('Leme', 0);
  const extra = p.leitura('Momento do comando (x; y; z)'), rolagem = p.leitura('Taxa de rolagem'), nariz = p.leitura('Arfagem');
  const comando = () => [profundor, aileron, leme].map((f) => f.valor * GRAU);
  let x;

  p.inicio(() => { x = [0, 0.04 / 0.9, 0, 0, 0, 0]; }); // sem comando, C_m = 0 em α = 0,044 rad
  p.fisica(0.005, (h) => { x = rk4(derivada(comando()), x, h); });
  p.quadro((_, dt) => {
    const [e, a, l] = comando(), K = 0.035 / GRAU;
    aviao.grupo.rotation.set(x[0], -x[1], -x[2]); // da convenção da aviação para z para cima
    aviao.defletir(e, a, l); aviao.helice.rotation.x += 9 * dt;
    setas[0].mover([-0.76, -0.2, 0.04], [-0.76, -0.2, 0.04 + K * e]); setas[1].mover([-0.08, 0.7, 0.06], [-0.08, 0.7, 0.06 + K * a]);
    setas[2].mover([-0.08, -0.7, 0.06], [-0.08, -0.7, 0.06 - K * a]); setas[3].mover([-0.77, 0, 0.2], [-0.77, -K * l, 0.2]);
    ar.forEach((r, i) => { r[0] = r[0] < -2.5 ? 2.5 : r[0] - 2.5 * dt; geo.attributes.position.array.set([...r, r[0] + 0.28, r[1], r[2]], i * 6); });
    geo.attributes.position.needsUpdate = true;
    const zero = momentos(0, 0, [0, 0, 0], [0, 0, 0]), M = momentos(0, 0, [0, 0, 0], [e, a, l]);
    extra(`${M.map((m, i) => br(m - zero[i], 2)).join('; ')} N·m`); rolagem(`${br(x[3] / GRAU, 0)}°/s`); nariz(`${br(x[1] / GRAU, 1)}°`);
  });
}
