import { br } from '../palco.js';

export const descricao = 'O robô montado peça por peça a partir do URDF: caixa, duas rodas, dois apoios e um laser em cima. O laser solta raios em volta. Quando fica baixo, os raios que batem nas rodas aparecem em vermelho.';
export const dica = 'Baixe o laser até 17 cm, a primeira versão do capítulo: ele passa a ver as próprias rodas. Depois separe as peças para ver a árvore.';
export const opcoes = { camera: [0.95, -1.15, 0.85], alvo: [0, 0, 0.12], proporcao: 1.35, zoom: true, girar: false };
export const estatica = true;

const RAIO = 0.1, MEIA = 0.02, LADO = 0.2, N = 72, LX = 0.1;
/** Distância do laser até uma das rodas na direção do ângulo a, com o laser à altura z. Infinito se passa por cima. */
export function vistaDaRoda(a, z) {
  const h = z - RAIO; if (Math.abs(h) >= RAIO) return Infinity;
  const meio = Math.sqrt(RAIO ** 2 - h ** 2), dx = Math.cos(a), dy = Math.sin(a); let perto = Infinity;
  for (const s of [-1, 1]) { let t0 = 0, t1 = Infinity; for (const [o, d, i, f] of [[LX, dx, -meio, meio], [0, dy, s * LADO - MEIA, s * LADO + MEIA]]) { if (Math.abs(d) < 1e-9) { if (o < i || o > f) t0 = Infinity; continue; } const u = (i - o) / d, v = (f - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 < t1 && t0 > 0) perto = Math.min(perto, t0); }
  return perto;
}
export default function (p) {
  const { COR, THREE } = p; p.piso(2, 10);
  const caixa = p.caixote(0.34, 0.3, 0.07, COR.turquesa), rodas = [-1, 1].map(() => p.adicionar(new THREE.Mesh(new THREE.CylinderGeometry(RAIO, RAIO, 2 * MEIA, 36), p.material(COR.apagado)))), apoios = [-1, 1].map(() => p.adicionar(new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), p.material(COR.claro))));
  const laser = p.adicionar(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 28), p.material(COR.laranja))), haste = p.linha([], COR.claro, 3); laser.rotation.x = Math.PI / 2;
  const raios = Array.from({ length: N }, () => p.linha([], COR.laranja, 1.2)), juntas = Array.from({ length: 5 }, () => p.linha([], COR.amarelo, 2.5)), nomes = ['base_link', 'roda_direita', 'roda_esquerda', 'laser', 'base_footprint'].map((s) => p.rotulo(s, [0, 0, 0], COR.claro));
  const alt = p.faixa('Altura do laser até o chão', { min: 16, max: 28, passo: 1, valor: 24, unidade: ' cm', aoMudar: mostrar }), sep = p.faixa('Separar as peças', { min: 0, max: 100, passo: 5, valor: 0, unidade: '%', aoMudar: mostrar }), lr = p.leitura('Raios que batem nas rodas'), lm = p.leitura('Menor leitura nelas');
  function mostrar() {
    const s = sep.valor / 100, z = alt.valor / 100, c = [0, 0, RAIO + 0.12 * s]; caixa.position.set(...c);
    rodas.forEach((r, i) => r.position.set(0, (2 * i - 1) * (LADO + 0.22 * s), c[2])); apoios.forEach((a, i) => a.position.set((2 * i - 1) * 0.14, 0, 0.02)); const l = [LX, 0, z + 0.3 * s]; laser.position.set(...l); haste.pontos([[LX, 0, c[2] + 0.035], [LX, 0, l[2] - 0.02]]);
    const pontas = [[0, -LADO - 0.22 * s, c[2]], [0, LADO + 0.22 * s, c[2]], l, [0, 0, 0]]; juntas.forEach((j, i) => { j.visible = s > 0 && i < 4; if (j.visible) j.pontos([c, pontas[i]]); });
    [c, ...pontas].forEach((q, i) => { nomes[i].visible = s > 0.3; nomes[i].position.set(q[0], q[1], q[2] + (i === 4 ? -0.05 : i === 0 ? 0.08 : i === 3 ? 0.07 : 0.14)); });
    let bate = 0, menor = Infinity; raios.forEach((r, i) => { const a = (2 * Math.PI * i) / N, d = vistaDaRoda(a, z), v = d < Infinity; if (v) { bate++; menor = Math.min(menor, d); } const f = v ? d : 0.75; r.material.color.setHex(v ? COR.vermelho : COR.laranja); r.material.linewidth = v ? 4 : 1.2; r.pontos([l, [LX + f * Math.cos(a), f * Math.sin(a), z]]); r.visible = s === 0; });
    lr(`${bate} de ${N}`); lm(bate ? `${br(100 * menor, 0)} cm` : 'nenhuma'); p.desenhar();
  }
  mostrar();
}
