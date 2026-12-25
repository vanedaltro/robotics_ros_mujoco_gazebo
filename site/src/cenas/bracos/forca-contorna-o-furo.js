import { br } from '../palco.js';
import { corDaTensao } from './_viga.js';

export const descricao = 'Uma chapa puxada para os lados, com um furo no meio. A altura e a cor mostram a tensão: em cima e embaixo do furo sobem dois picos, e nos lados há dois vales.';
export const dica = 'O furo redondo dá 3. Deixe-o mais atravessado, como uma trinca, e veja os picos. Depois deite o mesmo furo na direção da força.';
export const opcoes = { camera: [1.5, -3.7, 2.9], alvo: [0, 0, 0.2], proporcao: 1.45 };
export const estatica = true;

const NR = 60, NT = 144, FORA = 1.75, ALT = 0.2, TETO = 7;

export default function (p) {
  const { COR, THREE } = p, cor = corDaTensao(p), g = new THREE.BufferGeometry(), n = (NR + 1) * (NT + 1), indices = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; indices.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(indices); const chapa = p.adicionar(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }))); chapa.frustumCulled = false;
  const borda = p.linha([], COR.claro, 3), plano = p.linha([], COR.apagado, 1.5), nome = p.rotulo('', [0, 0, 0], COR.laranja);
  for (const d of [-1, 1]) for (const y of [-0.8, 0, 0.8]) { const x = Math.sqrt(FORA ** 2 - y * y); p.seta([d * (x + 0.05), y, ALT], [d * (x + 0.45), y, ALT], COR.laranja, 0.02); }
  const forma = p.faixa('Largura do furo, atravessado à força', { min: 0.2, max: 3, passo: 0.1, valor: 1, unidade: 'vezes o comprimento', aoMudar: mostrar });
  const lp = p.leitura('Pico na borda do furo'), lc = p.leitura('Com 10 MPa longe do furo');

  /** Chapa infinita com furo elíptico (Inglis), pela transformação z = R(ζ + m/ζ). A soma das tensões principais é 4 Re(φ'/ω'). */
  function mostrar() {
    const k = forma.valor, m = (1 - k) / (1 + k), R = 0.34 / (1 + Math.abs(m)), pos = g.attributes.position, tons = g.attributes.color, contorno = [], fundo = [];
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NT; j++) {
      const t = (2 * Math.PI * j) / NT, rho = (FORA / R) ** ((i / NR) ** 1.25), c2 = Math.cos(2 * t) / rho ** 2, s2 = -Math.sin(2 * t) / rho ** 2;
      const x = R * (rho + m / rho) * Math.cos(t), y = R * (rho - m / rho) * Math.sin(t);
      const na = 1 - (2 - m) * c2, nb = -(2 - m) * s2, da = 1 - m * c2, db = -m * s2, soma = (na * da + nb * db) / (da * da + db * db);
      const z = ALT * Math.max(-1, Math.min(TETO, soma)), q = i * (NT + 1) + j, c = cor(Math.min(1, Math.max(0, soma) / 4));
      pos.setXYZ(q, x, y, z); tons.setXYZ(q, c.r, c.g, c.b); if (!i) { contorno.push([x, y, z + 0.008]); fundo.push([x, y, 0]); }
    }
    pos.needsUpdate = tons.needsUpdate = true; g.computeVertexNormals(); borda.pontos(contorno); plano.pontos(fundo);
    const pico = 1 + 2 * k; nome.element.textContent = `${br(pico, 1)} vezes`; nome.position.set(0, R * (1 - m), ALT * Math.min(TETO, pico) + 0.16);
    lp(`${br(pico, 1)} vezes a da chapa`); lc(`${br(10 * pico, 0)} MPa na borda`); p.desenhar();
  }
  mostrar();
}
