// Cinemática de uma cadeia de elos e juntas, sem desenho. As mesmas contas do capítulo 4.2.
// Uma receita é uma lista de peças "junta:elo", como "Rz:x0.30": gira em z, depois anda 0,30 m em x.

export const PASSO = 0.1; // m por volta da junta de parafuso
const X = ['x', 'y', 'z'], depois = (e, n = 1) => X[(X.indexOf(e) + n) % 3];

/** Cada tipo vira uma lista de movimentos simples: R gira, P anda, H gira e anda junto. */
export const TIPOS = {
  F: { nome: 'fixa', simples: () => [] },
  R: { nome: 'rotativa', simples: (e) => [['R', e]] },
  P: { nome: 'prismática', simples: (e) => [['P', e]] },
  H: { nome: 'parafuso', simples: (e) => [['H', e]] },
  C: { nome: 'cilíndrica', simples: (e) => [['R', e], ['P', e]] },
  U: { nome: 'universal', simples: (e) => [['R', depois(e)], ['R', depois(e, 2)]] },
  E: { nome: 'plana', simples: (e) => [['P', depois(e)], ['P', depois(e, 2)], ['R', e]] },
  S: { nome: 'esférica', simples: () => [['R', 'z'], ['R', 'y'], ['R', 'x']] },
  L: { nome: 'livre (sem junta)', simples: () => [['P', 'x'], ['P', 'y'], ['P', 'z'], ['R', 'z'], ['R', 'y'], ['R', 'x']] },
};
export const simples = (peca) => TIPOS[peca.tipo].simples(peca.eixo);
export const liberdades = (pecas) => pecas.reduce((s, c) => s + simples(c).length, 0);

export const ler = (receita) => receita.trim().split(/\s+/).map((t) => { const [, tipo, eixo, para, elo] = t.match(/^([A-Z])([xyz]?):([xyz])(-?[\d.]+)$/); return { tipo, eixo: eixo || 'z', para, elo: Number(elo) }; });
export const escrever = (pecas) => pecas.map((c) => `${c.tipo}${'FSL'.includes(c.tipo) ? '' : c.eixo}:${c.para}${c.elo.toFixed(2)}`).join(' ');

export const IDENTIDADE = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
export const vezes = (A, B) => A.map((l) => B[0].map((_, j) => l.reduce((s, v, k) => s + v * B[k][j], 0)));
export function anda(eixo, d) { const T = IDENTIDADE.map((l) => [...l]); T[X.indexOf(eixo)][3] = d; return T; }
export function gira(eixo, a) {
  const T = IDENTIDADE.map((l) => [...l]), i = (X.indexOf(eixo) + 1) % 3, j = (i + 1) % 3;
  T[i][i] = T[j][j] = Math.cos(a); T[i][j] = -Math.sin(a); T[j][i] = Math.sin(a); return T;
}
/** Matriz de um movimento simples. q em radianos ou metros. */
export const mover = ([tipo, eixo], q) => (tipo === 'P' ? anda(eixo, q) : tipo === 'R' ? gira(eixo, q) : vezes(gira(eixo, q), anda(eixo, (PASSO * q) / (2 * Math.PI))));

/** Devolve a matriz da ponta, a de cada peça (junta e elo) e o Jacobiano 6 × n, na base. */
export function resolver(pecas, q) {
  let T = IDENTIDADE, k = 0; const partes = [], eixos = [];
  for (const c of pecas) {
    let J = IDENTIDADE;
    for (const m of simples(c)) {
      const A = vezes(T, J), i = X.indexOf(m[1]);
      eixos.push({ tipo: m[0], z: [0, 1, 2].map((l) => A[l][i]), o: [0, 1, 2].map((l) => A[l][3]) });
      J = vezes(J, mover(m, q[k++]));
    }
    const parte = vezes(J, anda(c.para, c.elo)); partes.push(parte); T = vezes(T, parte);
  }
  const ponta = [0, 1, 2].map((l) => T[l][3]);
  const colunas = eixos.map(({ tipo, z, o }) => {
    if (tipo === 'P') return [...z, 0, 0, 0];
    const r = ponta.map((v, i) => v - o[i]), h = tipo === 'H' ? PASSO / (2 * Math.PI) : 0;
    return [z[1] * r[2] - z[2] * r[1] + h * z[0], z[2] * r[0] - z[0] * r[2] + h * z[1], z[0] * r[1] - z[1] * r[0] + h * z[2], ...z];
  });
  return { T, partes, J: [0, 1, 2, 3, 4, 5].map((l) => colunas.map((c) => c[l])) };
}

/** Quantas linhas são independentes, por eliminação com o maior pivô. */
export function posto(A, tol = 1e-3) {
  const M = A.map((l) => [...l]); let r = 0;
  while (r < M.length && M[0].length) {
    let maior = tol, pi = -1, pj = -1;
    for (let i = r; i < M.length; i++) for (let j = 0; j < M[0].length; j++) if (Math.abs(M[i][j]) > maior) { maior = Math.abs(M[i][j]); pi = i; pj = j; }
    if (pi < 0) break;
    [M[r], M[pi]] = [M[pi], M[r]];
    for (let i = r + 1; i < M.length; i++) { const f = M[i][pj] / M[r][pj]; for (let j = 0; j < M[0].length; j++) M[i][j] -= f * M[r][j]; }
    r++;
  }
  return r;
}
