import { br } from '../palco.js';
import { desenharCao } from './_cao.js';
import { PROVAS, ler } from './_andadas.js';

export const descricao = 'Dois quadrúpedes na mesma prova. O laranja treinou sempre com o mesmo robô em chão liso. O turquesa treinou com robôs e chãos sorteados. Nos degraus de até 8 centímetros o laranja tropeça e cai, e o turquesa passa devagar.';
export const dica = 'Troque a prova. No chão liso os dois parecem iguais, e é por isso que só o chão liso não serve de prova.';
export const opcoes = { camera: [1.4, -3.3, 1.7], alvo: [0, 0, 0.2] };

const NOMES = { degraus: 'degraus de até 8 cm', tranco: 'tranco de lado', plano: 'chão liso' }, ORDEM = Object.keys(NOMES), LADO = 0.75;
export default function (p) {
  const { THREE, COR } = p, chao = p.adicionar(new THREE.Group()), sem = desenharCao(p, COR.laranja), com = desenharCao(p, COR.turquesa), n1 = p.rotulo('sem sorteio', [0, 0, 0], COR.laranja), n2 = p.rotulo('com sorteio', [0, 0, 0], COR.turquesa); let qual = 0, t, centro;
  const b = p.botao(`Prova: ${NOMES[ORDEM[0]]}`, () => { qual = (qual + 1) % 3; b.textContent = `Prova: ${NOMES[ORDEM[qual]]}`; p.recomecar(); }, { destaque: true }), l1 = p.leitura('Sem sorteio'), l2 = p.leitura('Com sorteio');
  const riscos = Array.from({ length: 12 }, () => { const r = p.linha([[0, -1.4, 0.002], [0, 1.4, 0.002]], COR.risco, 1.5); chao.add(r); return r; }); riscos.forEach((r, i) => { r.position.x = i * 0.5 - 1; }); let caixas = [];
  function montar() { caixas.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); caixas = PROVAS[ORDEM[qual]].blocos.flatMap(([x, y, z, a, c, h, g]) => [LADO, -LADO].map((s) => { const m = p.caixote(2 * a, 2 * c, z + h, 0x47606a); chao.add(m); m.position.set(x, y + s, (z + h) / 2); m.rotation.z = g; return m; })); }
  function mostrar(f) { const k = Math.floor(t * 50), P = PROVAS[ORDEM[qual]], a = ler(P.sem, k), c = ler(P.com, k), x = Math.max(a.pos[0], c.pos[0]) - 0.25; centro += f * (x - centro); chao.position.x = -centro; for (const [r, q, s, n, l] of [[sem, a, LADO, n1, l1], [com, c, -LADO, n2, l2]]) { r.pose([q.pos[0] - centro, q.pos[1] + s, q.pos[2]], q.quat, q.juntas); r.pintar(q.chao); n.position.set(q.pos[0] - centro, q.pos[1] + s, 0.62); l(q.acabou ? `caiu em ${br(q.pos[0], 1)} m` : `${br(q.pos[0], 1)} m`); } }
  p.inicio(() => { t = 0; centro = 0; montar(); mostrar(1); }); p.quadro((_, dt) => { if (dt <= 0) return; t += dt; if (t > 6) p.recomecar(); else mostrar(1 - Math.exp(-4 * dt)); });
}
