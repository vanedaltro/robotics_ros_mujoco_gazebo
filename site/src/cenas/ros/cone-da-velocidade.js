import { br } from '../palco.js';

export const descricao = 'À esquerda, um robô e uma pessoa vistos de cima, com as velocidades em setas. À direita, o mapa de todas as velocidades que o robô pode escolher: as que batem em menos de 5 segundos aparecem em vermelho e formam um cone.';
export const dica = 'O ponto claro é a velocidade do robô. Tire-o do vermelho de dois jeitos: freando e virando. Depois mude a pressa da pessoa e veja o cone andar.';
export const opcoes = { plano: true, altura: 3.5, alvo: [0, 0, -0.1], proporcao: 1.9 };
export const estatica = true;

const PX = 4, PY = 4, R = 0.54, LIMITE = 5;
/** Primeiro instante em que os dois encostam, ou Infinity. */
export function bate(vx, vy, wx, wy) { const ux = vx - wx, uy = vy - wy, a = ux * ux + uy * uy, b = ux * PX + uy * PY, d = b * b - a * (PX * PX + PY * PY - R * R); return d > 0 && b > 0 ? (b - Math.sqrt(d)) / a : Infinity; }
export function menor(vx, vy, wx, wy) { const ux = vx - wx, uy = vy - wy, a = ux * ux + uy * uy, t = a ? Math.max(0, (ux * PX + uy * PY) / a) : 0; return Math.hypot(PX - ux * t, PY - uy * t) - R; }
export default function (p) {
  const { COR, THREE } = p, E = 0.5, K = 1.05, mesa = (x, y, z = 0) => [-2.7 + E * x, z, -1.1 + E * y], mapa = (x, y, z = 0) => [1.5 + K * x, z, K * y], disco = (r, cor) => { const m = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: cor, side: 2 }))); m.rotation.x = Math.PI / 2; return m; };
  const N = 161, pix = new Uint8Array(4 * N * N), tex = new THREE.DataTexture(pix, N, N); tex.colorSpace = THREE.SRGBColorSpace; p.limpezas.push(() => tex.dispose()); const q = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(2.4 * K, 2.4 * K), new THREE.MeshBasicMaterial({ map: tex, side: 2 }))); q.rotation.x = Math.PI / 2; q.position.set(1.5, 0.1, 0);
  disco(E * 0.24, COR.turquesa).position.set(...mesa(0, 0)); disco(E * 0.3, COR.laranja).position.set(...mesa(PX, PY)); p.rotulo('robô', mesa(-0.1, -0.65), COR.turquesa); p.rotulo('pessoa', mesa(PX, PY + 0.7), COR.laranja); p.rotulo('velocidades do robô', [1.5, 0, -1.5], COR.claro); p.rotulo('a sala', [-1.7, 0, -1.5], COR.claro);
  p.linha(Array.from({ length: 65 }, (_, i) => mapa(Math.cos((i * Math.PI) / 32), Math.sin((i * Math.PI) / 32), 0.02)), COR.apagado, 2); disco(0.02, COR.apagado).position.set(...mapa(0, 0, -0.02));
  const sr = p.seta(mesa(0, 0, -0.1), mesa(1, 0, -0.1), COR.turquesa, 0.03), sp = p.seta(mesa(PX, PY, -0.1), mesa(PX, PY - 1, -0.1), COR.laranja, 0.03), ponto = disco(0.05, COR.claro), fv = p.faixa('Velocidade do robô', { min: 0.1, max: 1, passo: 0.05, valor: 1, unidade: ' m/s', casas: 2, aoMudar: mostrar }), fr = p.faixa('Rumo do robô', { min: -90, max: 90, passo: 5, valor: 0, unidade: '°', casas: 0, aoMudar: mostrar }), fp = p.faixa('Velocidade da pessoa', { min: 0, max: 1.4, passo: 0.1, valor: 1, unidade: ' m/s', casas: 1, aoMudar: mostrar }), lb = p.leitura('Bate em'), lm = p.leitura('Passa a');
  function mostrar() {
    const w = -fp.valor, a = (fr.valor * Math.PI) / 180, vx = fv.valor * Math.cos(a), vy = fv.valor * Math.sin(a);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (2.4 * i) / (N - 1) - 1.2, y = (2.4 * j) / (N - 1) - 1.2, t = bate(x, y, 0, w), s = Math.min(1, 2.5 / t); pix.set(t < LIMITE ? [60 + 170 * s, 44 + 30 * s, 48 + 30 * s, 255] : [20, 34, 40, 255], 4 * (j * N + i)); } tex.needsUpdate = true;
    sr.mover(mesa(0, 0, -0.1), mesa(1.6 * vx, 1.6 * vy, -0.1)); sp.visible = fp.valor > 0; if (sp.visible) sp.mover(mesa(PX, PY, -0.1), mesa(PX, PY + 1.6 * w, -0.1)); ponto.position.set(...mapa(vx, vy, -0.1));
    const t = bate(vx, vy, 0, w); lb(t < Infinity ? `${br(t, 1)} s` : 'não bate'); lm(t < Infinity ? 'encosta' : `${br(100 * menor(vx, vy, 0, w), 0)} cm`); p.desenhar();
  }
  mostrar();
}
