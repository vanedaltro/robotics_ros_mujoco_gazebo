import { br } from '../palco.js';
import { parede, peca } from './_viga.js';

export const descricao = 'Um elo preso na parede, com uma força em um ponto dele. Embaixo, um triângulo mostra o momento, maior na base e zero no ponto da força. A cor do elo mostra a tensão.';
export const dica = 'Leve a força para a ponta e olhe a base. Depois afine a peça: a cor fica igual no comprimento todo, com menos plástico.';
export const opcoes = { camera: [0.25, -4.1, 1.15], alvo: [0.05, 0, -0.18], proporcao: 1.6 };
export const estatica = true;

const L = 100, B = 10, H = 10, E = 3000, X = 0.024, X0 = -1.2, N = 200, LIMITE = 50; // mm, MPa

export default function (p) {
  const { COR } = p; parede(p, X0); const elo = peca(p), seta = p.seta([0, 0, 1], [0, 0, 0], COR.laranja, 0.03), nF = p.rotulo('força', [0, 0, 0], COR.laranja);
  const cheio = p.adicionar(new p.THREE.Mesh(new p.THREE.BufferGeometry(), new p.THREE.MeshBasicMaterial({ color: COR.azul, transparent: true, opacity: 0.35, side: p.THREE.DoubleSide }))); cheio.frustumCulled = false;
  const Z = -0.72; p.linha([[X0, 0, Z], [X0 + L * X, 0, Z]], COR.apagado, 1.5); const risco = p.linha([], COR.azul, 2.5); p.rotulo('momento em cada ponto', [X0 + 1.55, 0, Z - 0.42], COR.azul);
  let afinada = false;
  const F = p.faixa('Força', { min: 5, max: 80, passo: 1, valor: 60, unidade: 'N', aoMudar: mostrar }), onde = p.faixa('Onde ela age', { min: 20, max: 100, passo: 1, valor: 100, unidade: 'mm da base', aoMudar: mostrar });
  const bt = p.botao('Afinar a peça', () => { afinada = !afinada; bt.textContent = afinada ? 'Voltar à peça reta' : 'Afinar a peça'; mostrar(); }, { destaque: true });
  const ls = p.leitura('Tensão na base'), ld = p.leitura('A ponta desce'), lp = p.leitura('Plástico gasto');
  function mostrar() {
    const a = onde.valor, h = (x) => (afinada ? H * Math.max(0.22, Math.sqrt(Math.max(0, 1 - x / L))) : H), M = (x) => F.valor * Math.max(0, a - x), sigma = (x) => (6 * M(x)) / (B * h(x) ** 2);
    const w = [0], g = [0]; let area = 0;
    for (let i = 0; i < N; i++) { const x = ((i + 0.5) * L) / N, d = L / N; g.push(g[i] + (d * M(x) * 12) / (E * B * h(x) ** 3)); w.push(w[i] + (d * (g[i] + g[i + 1])) / 2); area += (d * h(x)) / (L * H); }
    const em = (s, l) => { const q = Math.min(N - 1, Math.floor(s * N)), r = s * N - q; return l[q] * (1 - r) + l[q + 1] * r; };
    elo.formar((s, u, v) => { const x = s * L, y = (v * h(x)) / 2; return { em: [X0 + (x + y * em(s, g)) * X, (u * B * X) / 2, (y - em(s, w)) * X], tom: (sigma(x) * Math.abs(v)) / LIMITE }; });
    const s = a / L, topo = (h(a) / 2 - em(s, w)) * X, xf = X0 + a * X; seta.mover([xf, 0, topo + 0.2 + F.valor * 0.007], [xf, 0, topo + 0.01]); nF.position.set(xf, 0, topo + 0.3 + F.valor * 0.007);
    const alto = (M(0) / 8000) * 0.62, xa = X0 + a * X; risco.pontos([[X0, 0, Z], [X0, 0, Z - alto], [xa, 0, Z]]);
    cheio.geometry.dispose(); cheio.geometry = new p.THREE.BufferGeometry().setFromPoints([[X0, 0, Z], [X0, 0, Z - alto], [xa, 0, Z]].map((q) => new p.THREE.Vector3(...q)));
    ls(sigma(0) > LIMITE ? `${br(sigma(0), 0)} MPa: quebra` : `${br(sigma(0), 0)} MPa de ${LIMITE}`); ld(`${br(w[N], 1)} mm`); lp(`${br(area * 100, 0)}%`); p.desenhar();
  }
  mostrar();
}
