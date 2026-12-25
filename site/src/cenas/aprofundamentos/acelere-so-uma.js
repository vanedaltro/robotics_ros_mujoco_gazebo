import { br } from '../palco.js';

export const descricao = 'Um braço de três hastes iguais, visto de cima. Só a junta escolhida acelera: tudo depois dela se move como uma peça só, e a coluna da matriz de massa mostra o torque que cada junta precisa fazer.';
export const dica = 'Acelere a junta 1 com o braço esticado e depois dobre o cotovelo: o número grande despenca. Repare que as juntas paradas também fazem força.';
export const opcoes = { camera: [0.2, -2.7, 4.5], alvo: [0.2, 0.4, 0], proporcao: 1.35 };

const GRAU = Math.PI / 180, S = [1, 0, 0], I_ELO = [[1 / 3, 0, 1 / 2], [0, 1, 0], [1 / 2, 0, 1]], N = 3;
const vezes = (A, v) => A.map((l) => l.reduce((s, a, j) => s + a * v[j], 0)), transposta = (A) => A[0].map((_, j) => A.map((l) => l[j]));
const produto = (A, B) => A.map((l) => B[0].map((_, j) => l.reduce((s, a, k) => s + a * B[k][j], 0)));
const levar = (q, L) => { const c = Math.cos(q), s = Math.sin(q); return [[1, 0, 0], [s * L, c, s], [c * L, -s, c]]; };

/** O CRBA do capítulo: junta as inércias da ponta para a base. */
export function crba(q) {
  const n = q.length, X = q.map((a, i) => levar(a, i ? 1 : 0)), composta = q.map(() => I_ELO.map((l) => [...l])), M = q.map(() => Array(n).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    let F = vezes(composta[i], S); M[i][i] = F[0];
    for (let j = i; j > 0; j--) { F = vezes(transposta(X[j]), F); M[i][j - 1] = M[j - 1][i] = F[0]; }
    if (i > 0) { const soma = produto(transposta(X[i]), produto(composta[i], X[i])); composta[i - 1] = composta[i - 1].map((l, a) => l.map((v, b) => v + soma[a][b])); }
  }
  return M;
}

export default function (p) {
  const { COR } = p;
  p.piso(9, 18).position.z = -0.12;
  const elos = Array.from({ length: N }, () => { const g = new p.THREE.Group(), b = p.caixote(1, 0.16, 0.1, COR.claro), j = p.roda(0.13, 0.2, COR.apagado); b.position.x = 0.5; j.rotation.x = Math.PI / 2; g.add(b, j); p.adicionar(g); return { g, b, j }; });
  const torques = elos.map(() => ({ arco: p.linha([], COR.laranja, 4), r: p.rotulo('', [0, 0, 0], COR.laranja) }));
  const junta = p.escolha('Acelere só a', [['0', 'junta 1'], ['1', 'junta 2'], ['2', 'junta 3']]);
  const dobras = [2, 3].map((k) => p.faixa(`Junta ${k}`, { min: 0, max: 180, passo: 5, valor: 0, unidade: '°', casas: 0 }));
  const matriz = p.matriz('Matriz de massa (kg·m²)', 2);
  p.quadro((t) => {
    const s = Number(junta.valor), base = [0, dobras[0].valor * GRAU, dobras[1].valor * GRAU], M = crba(base), q = base.map((v, i) => v + (i === s ? 0.13 * Math.sin(3 * t) : 0));
    let x = -1.2, y = 0, a = 0;
    elos.forEach(({ g, b, j }, i) => {
      a += q[i]; g.position.set(x, y, 0); g.rotation.z = a; b.material.color.set(i >= s ? COR.turquesa : COR.claro); j.material.color.set(i === s ? COR.laranja : COR.apagado);
      // O arco cresce com o torque que esta junta faz para só a escolhida acelerar.
      const tau = M[i][s], giro = 0.55 * Math.sign(tau) * Math.sqrt(Math.abs(tau)), P = 24;
      torques[i].arco.pontos(Math.abs(giro) < 0.05 ? [] : Array.from({ length: P + 1 }, (_, k) => [x + 0.27 * Math.cos(a + (giro * k) / P + 2), y + 0.27 * Math.sin(a + (giro * k) / P + 2), 0.12]));
      torques[i].r.texto(`${br(tau, 2)} N·m`); torques[i].r.position.set(x - 0.1, y - 0.42, 0.1);
      x += Math.cos(a); y += Math.sin(a);
    });
    matriz(M, { titulo: `Matriz de massa; a coluna ${s + 1} são os torques acima`, colunas: ['1', '2', '3'], linhas: ['1', '2', '3'] });
  });
}
