import { br } from '../palco.js';

export const descricao = 'Uma régua fina em pé, com pinos nas pontas, recebe uma carga por cima. Até certa carga ela fica reta. Passou, ela foge de lado e a carga desce. Um pouco mais e ela quebra.';
export const dica = 'Suba a carga devagar. Nada acontece, nada acontece, e de repente a régua foge. Depois encurte e tente de novo.';
export const opcoes = { camera: [0.75, -3.45, 0.95], alvo: [0, 0, 0.8], proporcao: 1.45 };
export const estatica = true;

const EI = 3000 * 33.75, B = 15, H = 3, M = 0.0085, N = 80, AREA = 45; // N·mm², mm, cena por mm

/** Integral elíptica completa K(k), pela média aritmético-geométrica. */
const K = (k) => { let a = 1, b = Math.sqrt(1 - k * k); for (let i = 0; i < 8; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return Math.PI / (2 * a); };

/** Ângulo nas pontas da régua dobrada com carga P = razao × P crítica (elástica de Euler, forma exata). */
export function anguloNaPonta(razao) {
  if (razao <= 1) return 0;
  let a = 0, b = 3.1; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (((2 * K(Math.sin(m / 2))) / Math.PI) ** 2 < razao) a = m; else b = m; }
  return (a + b) / 2;
}

export default function (p) {
  const { COR, THREE } = p; p.piso(6, 24); const g = new THREE.BoxGeometry(1, 1, 1, N, 1, 1), base = g.attributes.position.array.slice(), regua = p.adicionar(new THREE.Mesh(g, p.material(COR.turquesa))); regua.frustumCulled = false;
  const pe = p.caixote(0.4, 0.3, 0.06, COR.risco); pe.position.z = 0.03; const pinos = [0, 1].map(() => p.roda(0.03, 0.2, COR.claro)), prato = p.caixote(0.4, 0.3, 0.05, COR.risco), seta = p.seta([0, 0, 2], [0, 0, 1], COR.laranja, 0.03);
  const P = p.faixa('Carga', { min: 5, max: 110, passo: 1, valor: 30, unidade: 'N', aoMudar: mostrar }), L = p.faixa('Comprimento', { min: 90, max: 160, passo: 5, valor: 150, unidade: 'mm', aoMudar: mostrar });
  const lc = p.leitura('Ela foge com'), lf = p.leitura('Fugiu de lado'), le = p.leitura('Só pela conta F/A');
  le(`${br(50 * AREA, 0)} N`);
  function mostrar() {
    const critica = (Math.PI ** 2 * EI) / L.valor ** 2, razao = Math.min(P.valor / critica, 1.5), alfa = anguloNaPonta(razao), l2 = alfa ? (razao * critica) / EI : 0, d = L.valor / N, pts = [[0, 0, alfa]]; // x, z, ângulo
    let q = alfa, w = 0, x = 0, z = 0;
    for (let i = 0; i < N; i++) { for (let k = 0; k < 10; k++) { w -= (d / 10) * l2 * Math.sin(q); q += (d / 10) * w; x += (d / 10) * Math.sin(q); z += (d / 10) * Math.cos(q); } pts.push([x, z, q]); }
    const Z0 = 0.09, pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const [cx, cz, a] = pts[Math.round((base[3 * i] + 0.5) * N)], t = base[3 * i + 2] * H; pos.setXYZ(i, (cx + t * Math.cos(a)) * M, base[3 * i + 1] * B * M, Z0 + (cz - t * Math.sin(a)) * M); }
    pos.needsUpdate = true; g.computeVertexNormals(); regua.material.color.set(alfa ? COR.vermelho : COR.turquesa);
    const topo = Z0 + pts[N][1] * M; pinos[0].position.set(0, 0, Z0); pinos[1].position.set(0, 0, topo); prato.position.set(0, 0, topo + 0.05); seta.mover([0, 0, topo + 0.2 + P.valor * 0.0025], [0, 0, topo + 0.08]);
    lc(`${br(critica, 0)} N`); const dobra = 3000 * (H / 2) * 2 * Math.sqrt(l2) * Math.sin(alfa / 2); // MPa na curva mais fechada
    lf(!alfa ? 'está reta' : `${br(Math.max(...pts.map(([c]) => c)), 0)} mm${dobra > 50 ? ', e já quebrou' : ''}`); p.desenhar();
  }
  mostrar();
}
