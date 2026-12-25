import { br } from '../palco.js';
import { corDaTensao } from './_viga.js';

export const descricao = 'Um eixo de aço preso em uma ponta e torcido na outra. Riscos retos na superfície viram hélices. A cor vai do centro parado até a borda, onde a tensão é maior.';
export const dica = 'Aumente o torque e siga os riscos. Depois engrosse só um pouco o eixo: o giro cai com a quarta potência do diâmetro.';
export const opcoes = { camera: [2.7, -3.2, 1.5], alvo: [0.1, 0, 0], proporcao: 1.55 };
export const estatica = true;

const L = 100, G = 79000, LIMITE = 145, X = 0.024, X0 = -1.2, D = 0.075, AMPLIA = 25; // mm, MPa (cisalhamento, perto de 0,58 × 250), cena por mm

export default function (p) {
  const { COR, THREE } = p, cor = corDaTensao(p), preso = p.caixote(0.16, 1.3, 1.3, COR.risco); preso.position.x = X0 - 0.08;
  const corpo = p.adicionar(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, L * X, 64, 1, true), new THREE.MeshStandardMaterial({ roughness: 0.5 }))); corpo.rotation.z = Math.PI / 2; corpo.position.x = X0 + (L * X) / 2;
  const g = new THREE.RingGeometry(0.001, 1, 64, 12); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  const face = p.adicionar(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))); face.rotation.y = Math.PI / 2; face.position.x = X0 + L * X + 0.002;
  const riscos = Array.from({ length: 12 }, (_, i) => p.linha([], i ? COR.claro : COR.laranja, i ? 1.5 : 4)), raio = p.linha([], COR.laranja, 3), antes = p.linha([], COR.claro, 2, { tracejada: true }), arco = p.linha([], COR.laranja, 3);
  const T = p.faixa('Torque', { min: 0, max: 4, passo: 0.1, valor: 2, unidade: 'N·m', aoMudar: mostrar }), d = p.faixa('Diâmetro', { min: 4, max: 10, passo: 0.5, valor: 5, unidade: 'mm', aoMudar: mostrar });
  const lg = p.leitura('A ponta gira'), lt = p.leitura('Tensão na borda'), la = p.leitura('O desenho exagera'); la(`${AMPLIA} vezes`);
  function mostrar() {
    const J = (Math.PI * d.valor ** 4) / 32, giro = (T.valor * 1000 * L) / (G * J), tau = (16000 * T.valor) / (Math.PI * d.valor ** 3), r = (d.valor / 2) * D * 2, a = giro * AMPLIA, xf = X0 + L * X;
    corpo.scale.set(r, 1, r); corpo.material.color.copy(cor(tau / LIMITE)); face.scale.set(r, r, 1);
    for (let i = 0; i < g.attributes.position.count; i++) { const c = cor((Math.hypot(g.attributes.position.getX(i), g.attributes.position.getY(i)) * tau) / LIMITE); g.attributes.color.setXYZ(i, c.r, c.g, c.b); } g.attributes.color.needsUpdate = true;
    const em = (x, q, k = 1.012) => [x, -Math.cos(q) * r * k, Math.sin(q) * r * k];
    riscos.forEach((l, i) => l.pontos(Array.from({ length: 41 }, (_, k) => em(X0 + (L * X * k) / 40, 1.1 + (i * Math.PI) / 6 + (a * k) / 40))));
    raio.pontos([[xf + 0.01, 0, 0], em(xf + 0.01, 1.1 + a, 1)]); antes.pontos([[xf + 0.01, 0, 0], em(xf + 0.01, 1.1, 1)]); arco.pontos(a > 0.02 ? Array.from({ length: 25 }, (_, k) => em(xf + 0.01, 1.1 + (a * k) / 24, 1.25)) : []);
    lg(`${br((giro * 180) / Math.PI, 2)}°`); lt(`${br(tau, 0)} MPa${tau > LIMITE ? ': escoa' : ''}`); p.desenhar();
  }
  mostrar();
}
