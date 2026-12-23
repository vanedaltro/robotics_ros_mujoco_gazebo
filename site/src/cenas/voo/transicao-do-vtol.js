import { br, limitar, rk4 } from '../palco.js';
import { montarAviao } from './_comum.js';

export const descricao = 'Um avião com rotores verticais acelera, passa a sustentação dos rotores para a asa e volta a pairar. Duas setas mostram quem segura o peso.';
export const dica = 'Turquesa é a asa, laranja são os rotores. Troque para o nariz ingênuo e veja o avião subir com os rotores já zerados. O filme corre no dobro da velocidade, e o avião está ampliado.';
export const opcoes = { camera: [-6, -20, 14.5], alvo: [0, 0, 13] };

const M = 2, G = 9.81, IY = 0.32, FIM = 42;
const grampo = (v) => limitar(v, 0, 1);

export function referencia(t) {
  const a = grampo((t - 3) / 12), b = grampo((t - 23) / 14);
  return [13 * (a * a * (3 - 2 * a) - b * b * (3 - 2 * b)), 78 * ((a * (1 - a)) / 12 - (b * (1 - b)) / 14)];
}
/** Modelo longitudinal do capítulo. Estado: X, h, v, w, θ, q, T, P e o tempo. */
export const derivada = (vento, ingenuo, ver) => ([, h, v, w, th, q, T, P, t]) => {
  const [vr, dvr] = referencia(t), va = v - vento * Math.sin(Math.PI * grampo((t - 16) / 5)) ** 2;
  const sobe = Math.atan2(w, Math.max(0.15, va)), Q = 0.5 * 1.225 * 0.55 * (va * va + w * w);
  const CL = limitar(0.25 + 4.8 * (th - sobe), -0.8, 1.15), L = Q * CL, D = Q * (0.045 + 0.065 * CL * CL);
  const base = limitar(((M * G) / Math.max(Q, 1) - 0.25) / 4.8, -0.05, 0.09) * grampo(va / 8);
  const alvo = ingenuo ? base + sobe * grampo(va / 6)
    : limitar(base + 0.45 * sobe * grampo(va / 6) + grampo(va / 10) * (0.025 * (10 - h) - 0.035 * w), -0.15, 0.17);
  const fx = -L * Math.sin(sobe) - D * Math.cos(sobe), fz = L * Math.cos(sobe) - D * Math.sin(sobe);
  const faltaX = M * (dvr + 1.4 * (vr - v)) - fx, faltaZ = M * (G + 4 * (10 - h) - 3 * w) - fz, s = Math.sin(th), c = Math.cos(th);
  if (ver) ver.L = L;
  return [v, w, (P * c - T * s + fx) / M, (P * s + T * c + fz) / M - G, q, limitar(10 * (alvo - th) - 3 * q, -1.8, 1.8) / IY,
    (limitar(c * faltaZ - s * faltaX, 0, 32) - T) / 0.12, (limitar(c * faltaX + s * faltaZ, -6, 12) - P) / 0.2, 1];
};
export const INICIO = [0, 10, 0, 0, 0, 0, M * G, 0, 0];

export default function (p) {
  const { THREE, COR } = p, ESPACO = 15;
  const aviao = montarAviao(p); aviao.grupo.scale.setScalar(3);
  const rotores = [[0.35, 0.45], [0.35, -0.45], [-0.35, 0.45], [-0.35, -0.45]].map(([x, y]) => {
    const braco = p.caixote(0.75, 0.03, 0.03, COR.apagado); braco.position.set(0, y, 0.02);
    const h = p.caixote(0.3, 0.03, 0.01, COR.claro); h.position.set(x, y, 0.1); aviao.grupo.add(braco, h); return h;
  });
  const asa = p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.13), rotor = p.seta([0, 0, 0], [0, 0, 1], COR.laranja, 0.13);
  p.linha([[-40, 0, 10], [40, 0, 10]], COR.claro, 1.5, { tracejada: true }); p.rotulo('10 m pedidos', [-4.8, 0, 9.3]);
  const postes = Array.from({ length: 7 }, () => { const o = p.caixote(0.25, 0.25, 20, COR.risco); o.position.set(0, 7, 10); return o; });
  const vento = p.faixa('Rajada de cauda', { min: 0, max: 4, passo: 0.5, valor: 1, unidade: 'm/s', aoMudar: () => p.recomecar() });
  let ingenuo = false, x, maior;
  const chave = p.botao('Usar o nariz ingênuo', () => { ingenuo = !ingenuo; p.recomecar(); });
  const velocidade = p.leitura('Velocidade'), maxima = p.leitura('Altura máxima'), rot = p.leitura('Rotores');
  p.inicio(() => { x = INICIO; maior = 10; chave.textContent = ingenuo ? 'Usar o nariz corrigido' : 'Usar o nariz ingênuo'; });
  p.fisica(0.0025, () => {
    if (x[8] > FIM) p.recomecar();
    x = rk4(derivada(vento.valor, ingenuo), x, 0.005); maior = Math.max(maior, x[1]);
  });
  const ver = {};
  p.quadro((_, dt) => {
    derivada(vento.valor, ingenuo, ver)(x);
    const [X, h, v, , th, , T, P] = x, k = 0.24;
    aviao.grupo.position.set(0, 0, h); aviao.grupo.rotation.y = -th; aviao.helice.rotation.x += 3 * P * dt;
    rotores.forEach((r, i) => { r.rotation.z += (i % 2 ? 1 : -1) * 4 * Math.sqrt(Math.max(T, 0)) * dt; });
    asa.mover([0.1, -0.7, h + 0.3], [0.1, -0.7, h + 0.3 + Math.max(0, k * ver.L)]); rotor.mover([-1.1, -0.7, h + 0.3], [-1.1, -0.7, h + 0.3 + k * T]);
    postes.forEach((o, i) => { o.position.x = (i - 3) * ESPACO - (X % ESPACO); });
    
    velocidade(`${br(v, 1)} m/s`); maxima(`${br(maior, 2)} m`); rot(`${br(T, 1)} N`);
  });
}
