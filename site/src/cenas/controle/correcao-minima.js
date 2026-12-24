import { br } from '../palco.js';

export const descricao = 'À esquerda, um robô perto de um pilar, com a velocidade que o piloto pediu em laranja e a corrigida em turquesa. À direita, o mapa das velocidades: uma reta corta fora as proibidas, e a correção é o ponto permitido mais próximo do pedido.';
export const dica = 'Gire o pedido. Enquanto ele cai do lado permitido, a barreira não faz nada. Depois aproxime o robô do pilar e veja a reta avançar.';
export const opcoes = { plano: true, altura: 3.5, alvo: [0, 0, -0.1], proporcao: 1.9 };
export const estatica = true;

const R = 0.6, N = [-0.8, 0.6];
/** h = distância até o pilar. A velocidade tem de cumprir n·v >= -alfa·h. */
export function corrigir([x, y], h, alfa) { const falta = Math.max(0, -alfa * h - (N[0] * x + N[1] * y)); return [x + falta * N[0], y + falta * N[1], falta]; }
export default function (p) {
  const { COR, THREE } = p, E = 1.15, K = 1.05, mesa = (x, y, z = 0) => [-1.2 + E * x, z, -0.35 + E * y], mapa = (x, y, z = 0) => [1.5 + K * x, z, K * y], disco = (r, cor) => { const m = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: cor, side: 2 }))); m.rotation.x = Math.PI / 2; return m; };
  disco(E * R, COR.apagado).position.set(...mesa(0, 0, 0.1)); p.rotulo('pilar', mesa(0, 0, -0.1), COR.claro); const robo = disco(0.09, COR.claro);
  const NP = 121, pix = new Uint8Array(4 * NP * NP), tex = new THREE.DataTexture(pix, NP, NP); tex.colorSpace = THREE.SRGBColorSpace; p.limpezas.push(() => tex.dispose()); const q = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(2.4 * K, 2.4 * K), new THREE.MeshBasicMaterial({ map: tex, side: 2 }))); q.rotation.x = Math.PI / 2; q.position.set(1.5, 0.1, 0);
  p.linha(Array.from({ length: 65 }, (_, i) => mapa(Math.cos((i * Math.PI) / 32), Math.sin((i * Math.PI) / 32), 0.02)), COR.apagado, 2); p.rotulo('velocidades do robô', [1.5, 0, -1.5], COR.claro); p.rotulo('vermelho: proibidas', [1.5, 0, 1.42], COR.vermelho);
  const s1 = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.025), s2 = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.03), a = disco(0.055, COR.laranja), b = disco(0.055, COR.turquesa), liga = p.linha([], COR.claro, 2, { tracejada: true }), fr = p.faixa('Rumo pedido', { min: -180, max: 180, passo: 5, valor: 0, unidade: '°', casas: 0, aoMudar: mostrar }), fh = p.faixa('Distância até o pilar', { min: 0, max: 80, passo: 5, valor: 40, unidade: ' cm', casas: 0, aoMudar: mostrar }), fa = p.faixa('Alfa', { min: 0.5, max: 3, passo: 0.5, valor: 1, casas: 1, aoMudar: mostrar }), lp = p.leitura('Pedido → corrigido'), lc = p.leitura('Correção');
  function mostrar() {
    const h = fh.valor / 100, g = (fr.valor * Math.PI) / 180, u = [Math.cos(g), Math.sin(g)], [x, y, falta] = corrigir(u, h, fa.valor), P = [N[0] * (R + h), N[1] * (R + h)];
    for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) pix.set(corrigir([(2.4 * i) / (NP - 1) - 1.2, (2.4 * j) / (NP - 1) - 1.2], h, fa.valor)[2] > 0 ? [112, 44, 50, 255] : [20, 34, 40, 255], 4 * (j * NP + i)); tex.needsUpdate = true;
    robo.position.set(...mesa(...P, -0.2)); s1.mover(mesa(...P, -0.1), mesa(P[0] + 0.7 * u[0], P[1] + 0.7 * u[1], -0.1)); s2.visible = Math.hypot(x, y) > 0.05; if (s2.visible) s2.mover(mesa(...P, -0.15), mesa(P[0] + 0.7 * x, P[1] + 0.7 * y, -0.15)); a.position.set(...mapa(...u, -0.1)); b.position.set(...mapa(x, y, -0.15)); liga.pontos([mapa(...u, -0.05), mapa(x, y, -0.05)]);
    lp(`(${br(u[0], 2)}; ${br(u[1], 2)}) → (${br(x, 2)}; ${br(y, 2)})`); lc(falta ? `${br(falta, 2)} m/s` : 'nenhuma'); p.desenhar();
  }
  mostrar();
}
