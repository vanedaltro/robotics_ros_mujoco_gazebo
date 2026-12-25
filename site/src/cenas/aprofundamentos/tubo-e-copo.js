import { br } from '../palco.js';

export const descricao = 'Dois tubos com a mesma queda de pressão enchem dois copos. O de cima tem 2 milímetros de raio; o de baixo, o raio que você escolher. As partículas do meio andam mais que as da borda.';
export const dica = 'Tire só 10% do raio e compare os copos: chega um terço a menos. Repare nas partículas encostadas na parede, quase paradas.';
export const opcoes = { camera: [0.1, -5, 1.5], alvo: [0.05, 0, 0], proporcao: 1.55 };

const MU = 1e-3, G = 80, REF = 0.002, D = 175, LENTO = 0.1, X0 = -2, X1 = 0.75, N = 110, COPO = 1;
/** Vazão no tubo em mL/s, pela fórmula do capítulo. */
export const vazao = (R) => (1e6 * Math.PI * G * R ** 4) / (8 * MU);
export const reynolds = (R) => (1000 * ((G * R * R) / (8 * MU)) * 2 * R) / MU;

export default function (p) {
  const { COR } = p, { THREE } = p, vidro = { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide };
  const tubos = [[0.85, COR.claro, 'raio de 2 mm'], [-0.5, COR.turquesa, 'o seu tubo']].map(([z, cor, nome]) => {
    const cano = p.malha(new THREE.CylinderGeometry(1, 1, X1 - X0, 40, 1, true), cor, vidro); cano.rotation.z = Math.PI / 2; cano.position.set((X0 + X1) / 2, 0, z);
    const gotas = p.adicionar(new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 10, 8), p.material(cor), N)); gotas.frustumCulled = false;
    const copo = p.malha(new THREE.CylinderGeometry(0.34, 0.34, 0.75, 40, 1, true), COR.claro, vidro), agua = p.malha(new THREE.CylinderGeometry(0.32, 0.32, 1, 40), cor); copo.position.set(1.35, 0, z - 0.6); copo.rotation.x = agua.rotation.x = Math.PI / 2;
    const jato = p.linha([], cor, 4); p.rotulo(nome, [X0 + 0.45, 0, z + 0.5], cor);
    // Sorteio uniforme na área do tubo: raio com a raiz, para não amontoar no centro.
    const part = Array.from({ length: N }, (_, i) => ({ q: Math.sqrt(((i * 0.618034) % 1) * 0.98), a: i * 2.399963, x: X0 + ((i * 0.4142136 + i * i * 0.0371) % 1) * (X1 - X0) }));
    return { z, cano, gotas, agua, jato, part, cheio: 0 };
  });
  const raio = p.faixa('Raio do seu tubo', { min: 1, max: 2.4, passo: 0.1, valor: 1.8, unidade: 'mm', aoMudar: () => p.recomecar() });
  const lq = p.leitura('Vazão: 2 mm / seu tubo'), lr = p.leitura('Seu tubo entrega'), lk = p.leitura('Reynolds do seu');
  p.inicio(() => tubos.forEach((t) => { t.cheio = 0; }));
  const R = (i) => (i ? raio.valor / 1000 : REF), m = new THREE.Matrix4();
  p.fisica(0.01, (h) => {
    const dt = h * LENTO; if (tubos.some((t) => t.cheio >= COPO)) { p.recomecar(); return; }
    tubos.forEach((t, i) => { t.cheio += dt * vazao(R(i)); const u = ((G * R(i) ** 2) / (4 * MU)) * D * dt; for (const g of t.part) { g.x += u * (1 - g.q * g.q); if (g.x > X1) g.x -= X1 - X0; } });
  });
  p.quadro(() => {
    tubos.forEach((t, i) => {
      const r = R(i) * D, fundo = t.z - 0.97, alto = Math.max(0.002, 0.73 * Math.min(1, t.cheio / COPO)); t.cano.scale.set(r, 1, r);
      t.part.forEach((g, k) => { m.setPosition(g.x, g.q * r * 0.94 * Math.cos(g.a), t.z + g.q * r * 0.94 * Math.sin(g.a)); t.gotas.setMatrixAt(k, m); }); t.gotas.instanceMatrix.needsUpdate = true;
      t.agua.scale.y = alto; t.agua.position.set(1.35, 0, fundo + alto / 2);
      t.jato.pontos([0, 0.2, 0.4, 0.6, 0.8, 1].map((s) => [X1 + 0.6 * s, 0, t.z + (fundo + alto - t.z) * s * s]));
    });
    const [a, b] = [0, 1].map((i) => vazao(R(i))); lq(`${br(a, 2)} / ${br(b, 2)} mL/s`); lr(`${br((100 * b) / a, 0)}% do outro`); lk(br(reynolds(R(1)), 0));
  });
}
