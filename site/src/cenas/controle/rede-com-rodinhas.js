import { br } from '../palco.js';
import { META, R, andar, barreira, rede } from './_barreira.js';
import { REDES } from './_redes-barreira.js';

export const descricao = 'Catorze partidas de um robô que precisa contornar um pilar até a meta, dirigido por uma rede neural. A cena alterna entre a rede treinada sem e com a barreira, e liga ou desliga a barreira. A rede treinada com ela, quando a perde, bate em todas.';
export const dica = 'Escolha a rede que treinou com a barreira e desligue a barreira. Os trechos amarelos são onde ela corrige a rede.';
export const opcoes = { plano: true, altura: 3.6, alvo: [0, 0, 0], proporcao: 1.45 };

const N = REDES.inicio.length;
export default function (p) {
  const { COR, THREE } = p, disco = (r, cor) => { const m = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: cor, side: 2 }))); m.rotation.x = Math.PI / 2; return m; };
  disco(R, COR.apagado).position.y = 0.1; p.rotulo('pilar', [0, -0.3, 0], COR.claro); const alvo = p.linha(Array.from({ length: 49 }, (_, i) => [META[0] + 0.2 * Math.cos((i * Math.PI) / 24), 0, 0.2 * Math.sin((i * Math.PI) / 24)]), COR.claro, 2); alvo.renderOrder = 1; p.rotulo('meta', [META[0], 0, 0.38], COR.claro);
  const robos = REDES.inicio.map(() => disco(0.055, COR.turquesa)), linhas = robos.map(() => p.linha([], COR.turquesa, 2.5)), geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(3 * N * 120), 3); geo.setAttribute('position', pos); const mexeu = p.adicionar(new THREE.Points(geo, new THREE.PointsMaterial({ color: COR.amarelo, size: 5, sizeAttenuation: false }))); mexeu.frustumCulled = false;
  let qual = 'com', liga = true, F, t; const br1 = p.botao('Rede: treinou com barreira', () => { qual = qual === 'com' ? 'sem' : 'com'; br1.textContent = `Rede: treinou ${qual} barreira`; p.recomecar(); }, { destaque: true }), b2 = p.botao('Desligar a barreira', () => { liga = !liga; b2.textContent = liga ? 'Desligar a barreira' : 'Ligar a barreira'; p.recomecar(); }), l1 = p.leitura('Batidas no treino'), l2 = p.leitura('Bateram agora'), l3 = p.leitura('Chegaram');
  p.inicio(() => {
    F = REDES.inicio.map((i) => { let q = i, v = [0, 0], bateu = false, chegou = 999; const c = [[...q, 0]]; for (let k = 1; k <= 119 && !bateu; k++) { const u = rede(REDES[qual].w, q, v), s = liga ? barreira(q, v, u) : u; [q, v] = andar(q, v, s); bateu = Math.hypot(...q) < R; if (!bateu && Math.hypot(q[0] - META[0], q[1] - META[1]) < 0.2) chegou = Math.min(chegou, k); c.push([...q, Math.hypot(s[0] - u[0], s[1] - u[1])]); } return { c, bateu, chegou }; });
    t = 0; l1(`${br(REDES[qual].batidas, 0)} em 32 mil`); mostrar();
  });
  function mostrar() {
    const k = Math.floor(t / 0.05); let n = 0, bat = 0, che = 0; F.forEach(({ c, bateu, chegou }, i) => { const j = Math.min(k, c.length - 1), acabou = bateu && k >= c.length - 1; robos[i].position.set(c[j][0], -0.2, c[j][1]); robos[i].material.color.set(acabou ? COR.vermelho : COR.turquesa); linhas[i].pontos(c.slice(0, j + 1).map(([x, y]) => [x, 0, y])); for (let m = 1; m <= j; m++) if (c[m][2] > 0.05) pos.setXYZ(n++, c[m][0], -0.1, c[m][1]); if (acabou) bat++; if (k >= chegou) che++; });
    pos.needsUpdate = true; geo.setDrawRange(0, n); l2(`${bat} de ${N}`); l3(`${che} de ${N}`);
  }
  p.quadro((_, dt) => { if (dt <= 0) return; t += dt; if (t > 8) p.recomecar(); else mostrar(); });
}
