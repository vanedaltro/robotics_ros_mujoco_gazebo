import { br, limitar } from '../palco.js';

export const descricao = 'Quatro triângulos retângulos iguais dentro de um quadrado. Numa arrumação sobra um quadrado inclinado, feito sobre a hipotenusa. Deslizando os triângulos, a mesma sobra vira dois quadrados, um sobre cada cateto.';
export const dica = 'Arraste a arrumação devagar. Os triângulos só escorregam: nada é cortado, então o laranja que sobra tem sempre a mesma área.';
export const opcoes = { plano: true, altura: 6, alvo: [0, 0, 0], proporcao: 1.2 };
export const estatica = true;

export default function (p) {
  const { COR, THREE } = p;
  const fundo = p.caixote(1, 0.1, 1, COR.laranja); fundo.position.y = 1;
  const moldura = p.linha([], COR.claro, 3);
  const tri = Array.from({ length: 4 }, () => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    const m = p.adicionar(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: COR.turquesa, side: THREE.DoubleSide }))); m.frustumCulled = false;
    const borda = p.linha([], COR.fundo, 2.5);
    return (ps) => { g.attributes.position.array.set(ps.flatMap(([x, z]) => [x, 0, z])); g.attributes.position.needsUpdate = true; borda.pontos([...ps, ps[0]].map(([x, z]) => [x, -0.1, z])); };
  });
  const nC = p.rotulo('c²'), nA = p.rotulo('a²'), nB = p.rotulo('b²');

  const k = p.faixa('Arrumação', { min: 0, max: 1, passo: 0.01, valor: 0, aoMudar: atualizar });
  const a = p.faixa('Cateto a', { min: 1, max: 5, passo: 0.5, valor: 3, unidade: 'm', aoMudar: atualizar }), b = p.faixa('Cateto b', { min: 1, max: 5, passo: 0.5, valor: 4, unidade: 'm', aoMudar: atualizar });
  const lerV = p.leitura('Área que sobra'), lerS = p.leitura('a² + b²'), lerC = p.leitura('Hipotenusa c');

  function atualizar() {
    const A = a.valor, B = b.valor, s = A + B, e = 5 / s, em = ([x, z]) => [(x - s / 2) * e, (z - s / 2) * e];
    // Um triângulo de cada vez, para ninguém passar por cima de ninguém.
    const [u, v, w] = [0, 1, 2].map((i) => limitar(3 * k.valor - i, 0, 1));
    const por = (i, dx, dz, ps) => tri[i](ps.map(([x, z]) => em([x + dx, z + dz])));
    por(0, 0, 0, [[0, 0], [A, 0], [0, B]]);
    por(1, -B * u, -A * u, [[s, s], [B, s], [s, A]]);
    por(2, A * v, 0, [[0, s], [0, B], [B, s]]);
    por(3, 0, B * w, [[s, 0], [s, A], [A, 0]]);
    fundo.scale.set(s * e, 1, s * e);
    moldura.pontos([[0, 0], [s, 0], [s, s], [0, s], [0, 0]].map((q) => { const [x, z] = em(q); return [x, -0.2, z]; }));
    nC.visible = k.valor === 0; nA.visible = nB.visible = k.valor === 1;
    for (const [n, q] of [[nC, [s / 2, s / 2]], [nA, [A / 2, B + A / 2]], [nB, [A + B / 2, B / 2]]]) { const [x, z] = em(q); n.position.set(x, 0, z); }
    lerV(`${br(s * s - 2 * A * B, 2)} m²`); lerS(`${br(A * A + B * B, 2)} m²`); lerC(`${br(Math.hypot(A, B), 2)} m`);
    p.desenhar();
  }
  atualizar();
}
