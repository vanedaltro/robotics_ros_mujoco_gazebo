import { br } from '../palco.js';
import { sorteador } from './_comum.js';

export const descricao = 'No chão, um mapa de posição por velocidade com uma elipse de dúvida. Prever inclina e estica a elipse; medir a posição a encolhe e corrige também a velocidade.';
export const dica = 'Cada ponto do chão é uma posição e uma velocidade. Prever inclina a elipse de 95%. Quando a faixa laranja corta a elipse inclinada, a velocidade vai junto.';
export const opcoes = { camera: [2, -11.5, 8.2], alvo: [2, 0.4, 0.4] };

/** Um ciclo com posição e velocidade. P = [Ppp, Ppv, Pvv]; q é a variância da aceleração desconhecida. */
export function prever({ x: [pos, v], P: [a, b, c] }, h, q) {
  return { x: [pos + h * v, v], P: [a + 2 * h * b + h * h * c + (q * h ** 4) / 4, b + h * c + (q * h ** 3) / 2, c + q * h * h] };
}
export function medir({ x: [pos, v], P: [a, b, c] }, z, R) {
  const S = a + R, k1 = a / S, k2 = b / S, nu = z - pos;
  return { x: [pos + k1 * nu, v + k2 * nu], P: [(1 - k1) * a, (1 - k1) * b, c - k2 * b] };
}
const VMIN = -3.2, FUNDO = 3.4, PASSOS = 7;

export default function (p) {
  const { COR, THREE } = p;
  const chao = p.piso(26, 26); chao.position.x = 2; chao.material.uniforms.raio.value = 15;
  p.seta([-4.5, 0, 0.01], [8.8, 0, 0.01], COR.apagado, 0.025); p.rotulo('posição (m)', [8, -0.5, 0], COR.apagado);
  p.seta([0, VMIN, 0.01], [0, 3.2, 0.01], COR.apagado, 0.025); p.rotulo('velocidade (m/s)', [-2.7, 2.9, 0], COR.apagado);
  for (const x of [-4, -2, 2, 4, 6]) p.rotulo(br(x, 0), [x, -0.3, 0], COR.apagado);

  const elipse = p.linha([], COR.turquesa, 4), centro = p.bola(0.13, COR.turquesa), sinoP = p.linha([], COR.turquesa, 3), sinoZ = p.linha([], COR.laranja, 3);
  const faixa = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(1, FUNDO - VMIN), new THREE.MeshBasicMaterial({ color: COR.laranja, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })));
  const guia = p.linha([], COR.turquesa, 1.5, { tracejada: true }), nomeZ = p.rotulo('', [0, 0, 0], COR.laranja);
  p.linha([[-4.5, FUNDO, 0], [8.8, FUNDO, 0]], COR.risco, 2);

  let alvo, vista, z, passo, sorte;
  const botao = p.botao('', () => {
    if (passo === 2 * PASSOS) { p.recomecar(); return; }
    if (passo % 2 === 0) { alvo = prever(alvo, 1, q.valor); z = null; }
    else {
      const instante = (passo + 1) / 2;
      z = instante === 1 ? 1.5 : 0.7 * instante + sorte.normal(0, Math.sqrt(R.valor)); // a primeira leitura é a do capítulo
      alvo = medir(alvo, z, R.valor);
    }
    passo++; rotular();
  }, { destaque: true });
  const rotular = () => { botao.textContent = passo === 2 * PASSOS ? 'Começar de novo' : passo % 2 ? 'Medir a posição' : 'Prever 1 segundo'; };
  const R = p.faixa('Variância do sensor (R)', { min: 0.1, max: 4, passo: 0.1, valor: 1, unidade: 'm²' });
  const q = p.faixa('Aceleração desconhecida (σₐ²)', { min: 0, max: 1, passo: 0.05, valor: 0, unidade: '(m/s²)²' });
  const lp = p.leitura('Posição'), lv = p.leitura('Velocidade'), lc = p.leitura('Covariância entre as duas');

  p.inicio(() => { alvo = { x: [0, 0], P: [1, 0, 1] }; vista = structuredClone(alvo); z = null; passo = 0; sorte = sorteador(4); rotular(); });
  p.quadro((_, dt) => {
    // O desenho persegue o resultado, para o olho acompanhar a elipse. Com a cena pausada, vai direto.
    const f = p.tocando ? 1 - Math.exp(-6 * dt) : 1;
    for (const c of ['x', 'P']) vista[c] = vista[c].map((v, i) => v + f * (alvo[c][i] - v));
    const { x: [pos, v], P: [a, b, c] } = vista;
    // Cholesky de P leva um círculo de raio √5,991 à elipse de 95%.
    const l11 = Math.sqrt(a), l21 = b / l11, l22 = Math.sqrt(Math.max(0, c - l21 * l21)), raio = Math.sqrt(5.991);
    elipse.pontos(Array.from({ length: 73 }, (_, i) => { const t = (i * Math.PI) / 36, u = raio * Math.cos(t), w = raio * Math.sin(t); return [pos + l11 * u, v + l21 * u + l22 * w, 0.04]; }));
    centro.position.set(pos, v, 0.08);
    guia.pontos([[pos, v, 0.05], [pos, FUNDO, 0.05], [pos, FUNDO, 3.6 / Math.sqrt(2 * Math.PI * a)]]);
    const sino = (media, P) => Array.from({ length: 107 }, (_, i) => -4.5 + i * 0.125).map((x) => [x, FUNDO, (3.6 * Math.exp(-((x - media) ** 2) / (2 * P))) / Math.sqrt(2 * Math.PI * P)]);
    sinoP.pontos(sino(pos, a));
    faixa.visible = nomeZ.visible = z !== null;
    sinoZ.pontos(z === null ? [] : sino(z, R.valor));
    if (z !== null) {
      faixa.position.set(z, (FUNDO + VMIN) / 2, 0.02); faixa.scale.x = 2 * Math.sqrt(R.valor);
      nomeZ.texto(`sensor: ${br(z, 1)} m`); nomeZ.position.set(z, VMIN - 0.3, 0);
    }
    const dp = alvo.P;
    lp(`${br(alvo.x[0], 2)} ± ${br(Math.sqrt(dp[0]), 2)} m`); lv(`${br(alvo.x[1], 2)} ± ${br(Math.sqrt(dp[2]), 2)} m/s`); lc(br(dp[1], 2));
  });
}
