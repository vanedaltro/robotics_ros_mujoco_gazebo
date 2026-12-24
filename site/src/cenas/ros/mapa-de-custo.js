import { br } from '../palco.js';
import { PAREDES, desenharCasa, robo } from './_casa.js';

export const descricao = 'Planta da casa colorida pelo custo de cada lugar: quente perto da parede, frio longe. Uma linha turquesa mostra a rota mais barata do quarto até a cozinha.';
export const dica = 'Tire toda a gordura e veja a rota raspar nas quinas. Depois engorde o robô: com 34 cm de raio, a porta da cozinha fecha.';
export const opcoes = { plano: true, altura: 7.3, alvo: [5, 0, 3], proporcao: 1.5 };
export const estatica = true;

const C = 0.05, NX = 200, NY = 120, DE = [1.6, 5.4], ATE = [8.4, 1.6];
/** Distância do ponto até a parede mais próxima, que tem 10 cm de grossura. */
export const folga = (x, y) => Math.min(...PAREDES.map(([a, b, c, d]) => Math.hypot(Math.max(Math.min(a, c) - 0.05 - x, 0, x - Math.max(a, c) - 0.05), Math.max(Math.min(b, d) - 0.05 - y, 0, y - Math.max(b, d) - 0.05))));
/** O custo do Nav2: 253 onde o robô encosta, caindo com a distância, e zero além da gordura. */
export const custo = (d, raio, gordura, queda = 3) => (d <= 0 ? 254 : d <= raio ? 253 : d > gordura ? 0 : Math.floor(252 * Math.exp(-queda * (d - raio))));
export function rota(custos) {
  const k = (x, y) => Math.floor(y / C) * NX + Math.floor(x / C), ini = k(...DE), fim = k(...ATE), g = new Float64Array(NX * NY).fill(Infinity), de = new Int32Array(NX * NY).fill(-1), fila = [[0, ini]]; g[ini] = 0;
  const entra = (e) => { let i = fila.push(e) - 1; while (i && fila[(i - 1) >> 1][0] > e[0]) { fila[i] = fila[(i - 1) >> 1]; i = (i - 1) >> 1; } fila[i] = e; };
  const sai = () => { const r = fila[0], e = fila.pop(); if (fila.length) { let i = 0; for (;;) { let f = 2 * i + 1; if (f >= fila.length) break; if (f + 1 < fila.length && fila[f + 1][0] < fila[f][0]) f++; if (fila[f][0] >= e[0]) break; fila[i] = fila[f]; i = f; } fila[i] = e; } return r; };
  while (fila.length) { const [v, a] = sai(); if (v > g[a]) continue; if (a === fim) break; const i = a % NX, j = Math.floor(a / NX); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = i + dx, y = j + dy, b = y * NX + x; if ((!dx && !dy) || x < 0 || y < 0 || x >= NX || y >= NY || custos[b] >= 253) continue; const n = v + Math.hypot(dx, dy) * (50 + 0.8 * custos[b]); if (n < g[b]) { g[b] = n; de[b] = a; entra([n, b]); } } }
  if (de[fim] < 0) return []; const r = []; for (let a = fim; a >= 0; a = de[a]) r.unshift([((a % NX) + 0.5) * C, (Math.floor(a / NX) + 0.5) * C]); return r;
}
export default function (p) {
  const { COR, THREE } = p, dist = Float64Array.from({ length: NX * NY }, (_, k) => folga(((k % NX) + 0.5) * C, (Math.floor(k / NX) + 0.5) * C)), pix = new Uint8Array(4 * NX * NY), tex = new THREE.DataTexture(pix, NX, NY);
  tex.colorSpace = THREE.SRGBColorSpace; const chao = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshBasicMaterial({ map: tex, side: 2 }))); chao.rotation.x = Math.PI / 2; chao.position.set(5, 0.1, 3); desenharCasa(p);
  const linha = p.linha([], COR.turquesa, 5), corpo = robo(p, COR.laranja); p.rotulo('quarto', [0.75, -0.4, 5.55], COR.claro); p.rotulo('cozinha', [9.3, -0.4, 0.4], COR.claro);
  const go = p.faixa('Gordura da parede', { min: 25, max: 100, passo: 5, valor: 70, unidade: ' cm', aoMudar: mostrar }), ra = p.faixa('Raio do robô', { min: 16, max: 40, passo: 2, valor: 24, unidade: ' cm', aoMudar: mostrar }), lc = p.leitura('Rota'), lf = p.leitura('Mais perto da parede');
  const frio = [16, 24, 29], quente = [205, 92, 40], preso = [120, 34, 40];
  function mostrar() {
    const custos = Array.from(dist, (d) => custo(d, ra.valor / 100, go.valor / 100)); custos.forEach((c, k) => { const t = c / 253, q = c >= 253 ? preso : frio.map((f, i) => Math.round(f + (quente[i] - f) * t)); pix.set([...q, 255], 4 * k); }); tex.needsUpdate = true;
    const r = rota(custos); linha.pontos(r.map(([x, y]) => [x, -0.2, y])); corpo.scale.setScalar(ra.valor / 20); corpo.por(...DE, -Math.PI / 2);
    if (!r.length) { lc('não existe'); lf('não passa'); } else { lc(`${br(r.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - r[i][0], y - r[i][1]), 0), 1)} m`); lf(`${br(100 * Math.min(...r.map(([x, y]) => folga(x, y))), 0)} cm`); } p.desenhar();
  }
  mostrar();
}
