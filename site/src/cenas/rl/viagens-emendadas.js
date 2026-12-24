import { br } from '../palco.js';

export const descricao = 'Uma grade com duas viagens gravadas que se cruzam: uma sai de A e cai na escada, a outra sai de B e chega na tomada. A cada rodada os valores se espalham para trás, até que A passe a apontar para a tomada, um caminho que ninguém fez inteiro.';
export const dica = 'Aperte "Mais uma rodada" e siga o número 10 andando para trás. Solte o robô antes da sexta rodada e depois dela: o cruzamento muda de ideia na segunda.';
export const opcoes = { plano: true, altura: 4.6, alvo: [0, 0, 0], proporcao: 1.5 };

const GAMA = 0.9, VIAGENS = [[[[0, 2], [1, 2], [2, 2], [3, 2], [3, 3], [3, 4]], -10], [[[3, 0], [3, 1], [3, 2], [4, 2], [5, 2], [6, 2]], 10]];
/** O caderno: cada movimento gravado, com a nota e se a viagem acabou ali. */
export const caderno = () => VIAGENS.flatMap(([c, fim]) => c.slice(1).map((para, k) => ({ de: c[k], para, nota: k === c.length - 2 ? fim : -1, fim: k === c.length - 2, q: 0 })));
const igual = (a, b) => a[0] === b[0] && a[1] === b[1], doLugar = (L, casa) => L.filter((l) => igual(l.de, casa));
export function rodada(L) { const novo = L.map((l) => l.nota + (l.fim ? 0 : GAMA * Math.max(...doLugar(L, l.para).map((m) => m.q)))); L.forEach((l, i) => { l.q = novo[i]; }); }
export const melhor = (L, casa) => doLugar(L, casa).sort((a, b) => b.q - a.q)[0];
export default function (p) {
  const { COR, THREE } = p, E = 0.82, P = ([i, j], y = 0) => [(i - 3) * E, y, (2 - j) * E], quadro = (casa, cor) => { const m = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), new THREE.MeshBasicMaterial({ color: cor, side: 2 }))); m.rotation.x = Math.PI / 2; m.position.set(...P(casa, 0.2)); return m; };
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) quadro([i, j], 0x182329);
  quadro([6, 2], 0x7a5a1c); quadro([3, 4], 0x702c32); p.rotulo('tomada', [P([6, 2])[0], -0.1, 0.55], COR.laranja); p.rotulo('escada', [P([3, 4])[0] + 0.85, -0.1, P([3, 4])[2]], COR.vermelho); p.rotulo('A', [P([0, 2])[0], -0.1, 0.55], COR.claro); p.rotulo('B', [P([3, 0])[0] - 0.6, -0.1, P([3, 0])[2]], COR.claro);
  let L, n, anda, espera; const setas = caderno().map((l) => { const a = P(l.de), b = P(l.para), m = (k) => a.map((v, i) => v + k * (b[i] - v)); return { s: p.seta(m(0.3), m(0.72), COR.apagado, 0.04), r: p.rotulo('', l.de[0] === l.para[0] ? [a[0] + 0.33, -0.2, (a[2] + b[2]) / 2 + (l.de[1] < 2 ? 0.22 : -0.08)] : [(a[0] + b[0]) / 2, -0.2, a[2] + 0.24], COR.claro) }; }), robo = p.bola(0.13, COR.turquesa);
  p.botao('Mais uma rodada', () => { rodada(L); n++; mostrar(); }, { destaque: true }); p.botao('Soltar o robô em A', () => { anda = [0, 2]; espera = 0.5; mostrar(); }); const ln = p.leitura('Rodadas'), lv = p.leitura('Valor de A'), lr = p.leitura('Robô');
  function mostrar() { setas.forEach(({ s, r }, i) => { const l = L[i]; s.traverse((o) => o.material?.color.set(n && l === melhor(L, l.de) ? COR.turquesa : COR.apagado)); r.texto(br(l.q, 1)); }); robo.position.set(...P(anda, -0.4)); ln(`${n}`); lv(n ? br(melhor(L, [0, 2]).q, 2) : '0'); lr(igual(anda, [6, 2]) ? 'chegou na tomada' : igual(anda, [3, 4]) ? 'caiu na escada' : igual(anda, [0, 2]) ? 'em A' : 'andando'); }
  p.inicio(() => { L = caderno(); n = 0; anda = [0, 2]; espera = -1; mostrar(); });
  p.quadro((_, dt) => { if (espera < 0 || dt <= 0) return; espera -= dt; if (espera > 0) return; const l = melhor(L, anda); if (!l) { espera = -1; return; } anda = l.para; espera = 0.45; mostrar(); });
}
