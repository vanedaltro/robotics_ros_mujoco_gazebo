import { doisMundos, arvore, cortar, tamanho, PARTIDA, META, G } from './_rrt.js';

export const descricao = 'Uma árvore cresce no mapa das posturas, a partir da postura inicial, com galhos na direção de pontos sorteados. Quando encosta na meta, o caminho é encurtado e o braço da esquerda o percorre sem bater.';
export const dica = 'Cada sorteio puxa o galho mais próximo. Quando ela chega, os atalhos cortam as voltas. Sorteie outra: o caminho nunca é o mesmo.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, -0.05], proporcao: 2 };

export default function (p) {
  const { COR, THREE } = p, { mapa, disco, braco } = doisMundos(p), N = 6000, geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(6 * N), 3); geo.setAttribute('position', pos);
  const galhos = p.adicionar(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: COR.turquesa }))); galhos.frustumCulled = false; const cru = p.linha([], COR.apagado, 3), curto = p.linha([], COR.laranja, 5), corpo = braco(COR.laranja, 9), aqui = disco(0.045, COR.laranja), sorteio = disco(0.03, COR.claro);
  disco(0.045, COR.amarelo).position.set(...mapa(META, -0.12)); p.rotulo('meta', mapa([META[0], META[1] + 34 * G], -0.2), COR.amarelo); let a, c, sorteios, anda, espera, t; p.botao('Sortear outra', () => p.recomecar(), { destaque: true });
  const ls = p.leitura('Sorteios'), lg = p.leitura('Galhos'), lc = p.leitura('Caminho cru → cortado');
  const por = (q) => { corpo(q); aqui.position.set(...mapa(q, -0.2)); };
  p.inicio(() => { a = arvore(); c = null; sorteios = 0; anda = 0; espera = 0; t = 0; geo.setDrawRange(0, 0); cru.pontos([]); curto.pontos([]); sorteio.visible = true; sorteio.position.set(...mapa(PARTIDA, -0.1)); por(PARTIDA); ls('0'); lg('1'); lc('procurando'); });
  p.quadro((_, dt) => {
    if (dt <= 0) return;
    if (!a.caminho) {
      t += 150 * dt; for (; t >= 1 && !a.caminho; t--) { const n = a.nos.length, r = a.tentar(); sorteios++; sorteio.position.set(...mapa(r.alvo, -0.1)); if (!r.bateu && n < N) { pos.setXYZ(2 * (n - 1), ...mapa(a.nos[a.pai[n]], -0.05)); pos.setXYZ(2 * (n - 1) + 1, ...mapa(r.novo, -0.05)); } }
      pos.needsUpdate = true; geo.setDrawRange(0, 2 * (a.nos.length - 1)); ls(String(sorteios)); lg(String(a.nos.length));
      if (a.caminho) { c = cortar(a.caminho); sorteio.visible = false; cru.pontos(a.caminho.map((q) => mapa(q, -0.08))); curto.pontos(c.map((q) => mapa(q, -0.1))); lc(`${Math.round(tamanho(a.caminho))}° → ${Math.round(tamanho(c))}°`); }
      return;
    }
    anda += 70 * dt; let falta = anda, k = 0; while (k < c.length - 2 && falta > tamanho([c[k], c[k + 1]])) { falta -= tamanho([c[k], c[k + 1]]); k++; }
    const s = Math.min(1, falta / tamanho([c[k], c[k + 1]])); por([0, 1].map((i) => c[k][i] + s * (c[k + 1][i] - c[k][i]))); if (k === c.length - 2 && s === 1 && (espera += dt) > 2) p.recomecar();
  });
}
