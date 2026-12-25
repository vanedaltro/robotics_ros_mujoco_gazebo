import { br } from '../palco.js';
import { grafico } from '../fisica/_comum.js';
import { corDaTensao } from './_viga.js';

export const descricao = 'Um corpo de prova preso em duas garras é puxado. Ele afina no meio e se parte. Ao lado, um ponto percorre a curva de tensão por deformação do material.';
export const dica = 'Puxe devagar e veja quanto do esticão ficaria se você soltasse. Depois troque o material: um avisa antes de quebrar, outro não.';
export const opcoes = { camera: [0, -5.2, 0.5], alvo: [0.1, 0, 0.1], proporcao: 1.6 };
export const estatica = true;

/** E em MPa; curva por trechos [deformação em %, tensão em MPa], simplificada, com números típicos. */
const MATERIAIS = [
  { nome: 'aço comum', E: 200000, curva: [[0, 0], [0.125, 250], [2, 255], [6, 340], [12, 395], [17, 400], [22, 350]], teto: 450 },
  { nome: 'alumínio 6061', E: 69000, curva: [[0, 0], [0.4, 276], [2, 290], [6, 308], [9, 310], [12, 290]], teto: 350 },
  { nome: 'PLA', E: 3000, curva: [[0, 0], [1.5, 45], [2, 50], [2.6, 49], [3.2, 46]], teto: 60 },
];
const tensao = (c, e) => { const i = Math.max(1, c.findIndex(([x]) => x >= e)), [xa, ya] = c[i - 1], [xb, yb] = c[i]; return ya + ((yb - ya) * (e - xa)) / (xb - xa); };
const CX = -1.25, N = 40;

export default function (p) {
  const { COR, THREE } = p, cor = corDaTensao(p);
  const g = new THREE.CylinderGeometry(1, 1, 1, 40, N, false), base = g.attributes.position.array.slice(), pos = g.attributes.position;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3));
  const cp = p.adicionar(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }))); cp.rotation.x = Math.PI / 2; cp.position.x = CX; cp.frustumCulled = false;
  const garras = [1, -1].map(() => p.caixote(0.6, 0.45, 0.28, COR.risco)), setas = [1, -1].map(() => p.seta([CX, 0, 0], [CX, 0, 1], COR.laranja, 0.03));
  let m = 0, em, desenho = [];
  const bm = p.botao('Trocar o material', () => { m = (m + 1) % MATERIAIS.length; puxa.definir(30); montar(); }, { destaque: true });
  const puxa = p.faixa('Quanto puxou, até romper', { min: 0, max: 100, passo: 1, valor: 30, unidade: '%', aoMudar: mostrar });
  const ln = p.leitura('Material'), lt = p.leitura('Tensão'), lf = p.leitura('100 mm, se soltar agora');
  const curva = p.linha([], COR.turquesa, 3), volta = p.linha([], COR.laranja, 2, { tracejada: true }), ponto = p.bola(0.055, COR.laranja), nome = p.rotulo('volta ao soltar', [0, 0, 0], COR.laranja);

  function montar() {
    for (const o of desenho) { p.cena.remove(o); o.element?.remove(); }
    const antes = new Set(p.cena.children), M = MATERIAIS[m], fim = M.curva.at(-1)[0];
    em = grafico(p, { canto: [0.05, 0, -0.85], largura: 2.35, altura: 1.75, xs: [0, fim * 1.08], ys: [0, M.teto], nomes: [`deformação, até ${br(fim, 1)}%`, `tensão, até ${M.teto} MPa`], titulo: 0 });
    desenho = p.cena.children.filter((o) => !antes.has(o)); curva.pontos(M.curva.map(([x, y]) => em(x, y))); bm.title = M.nome; mostrar();
  }
  function mostrar() {
    const M = MATERIAIS[m], fim = M.curva.at(-1)[0], e = (fim * puxa.valor) / 100, s = tensao(M.curva, e), partiu = puxa.valor >= 100, pico = Math.max(...M.curva.map(([, y]) => y)), ePico = M.curva.find(([, y]) => y === pico)[0];
    const fica = Math.max(0, e - (100 * s) / M.E), pescoco = Math.max(0, (e - ePico) / (fim - ePico)), L = 1.15 * (1 + (1.3 * e) / 100), abre = partiu ? 0.1 : 0;
    for (let i = 0; i < pos.count; i++) {
      const y = base[3 * i + 1], tampa = Math.hypot(base[3 * i], base[3 * i + 2]), meio = Math.exp(-((y / 0.11) ** 2));
      const r = (0.15 + 0.12 * Math.min(1, Math.max(0, (Math.abs(y) - 0.38) / 0.1)) ** 2) * (1 - (0.6 * e) / 100) * (1 - 0.45 * (fim > 5 ? 1 : 0.15) * pescoco * meio);
      pos.setXYZ(i, base[3 * i] * r, y * L + Math.sign(y) * abre, base[3 * i + 2] * r);
      if (partiu && Math.abs(y) < 1e-6 && tampa > 0) pos.setXYZ(i, 0, 0, 0);
      const c = cor(partiu ? 0 : (s / pico) * (0.55 + 0.4 * (Math.abs(y) < 0.38 ? 1 : 0))); g.attributes.color.setXYZ(i, c.r, c.g, c.b);
    }
    pos.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals();
    // Partida: some com a fatia do meio, para sobrar o vão entre os dois pedaços.
    if (partiu) g.setIndex(inteiro.filter((_, k) => { const t = Math.floor(k / 3) * 3; return ![0, 1, 2].some((j) => Math.abs(base[3 * inteiro[t + j] + 1]) < 1e-6); })); else g.setIndex(inteiro);
    garras.forEach((o, i) => o.position.set(CX, 0, (i ? -1 : 1) * (L / 2 + abre + 0.1))); setas.forEach((o, i) => { const d = i ? -1 : 1, z = L / 2 + abre + 0.26; o.mover([CX, 0, d * z], [CX, 0, d * (z + 0.08 + (partiu ? 0 : (0.3 * s) / pico))]); o.visible = !partiu && s > 0; });
    ponto.position.set(...em(e, s)); volta.pontos(fica > 0.01 && !partiu ? [em(e, s), em(fica, 0)] : []); nome.visible = fica > 0.3 && !partiu; const cabe = fica < 0.45 * fim; nome.position.set(...em(fica + (cabe ? 0.06 : -0.04) * fim, s * 0.3)); nome.center.set(cabe ? 0 : 1, 0.5);
    ln(M.nome); lt(partiu ? 'partiu' : `${br(s, 0)} MPa`); lf(partiu ? 'duas peças' : fica < 0.01 ? 'volta inteira' : `fica ${br(fica, 1)} mm maior`); p.desenhar();
  }
  const inteiro = [...g.index.array];
  montar();
}
