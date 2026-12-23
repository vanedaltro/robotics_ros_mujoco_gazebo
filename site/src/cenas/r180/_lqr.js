import { resolver, FISICA } from './modelo.js';

const { m, r, l, b, g } = FISICA;
const mult = (A, B) => A.map((linha) => B[0].map((_, j) => linha.reduce((s, v, k) => s + v * B[k][j], 0)));
const transp = (A) => A[0].map((_, j) => A.map((linha) => linha[j]));

/** Modelo linear do R180 em passos de T segundos. Estado: x, v, φ, ω. Entrada: torque por roda. */
export function discreto(T = 0.004, atrito = b) {
  // Cada coluna é a resposta das duas acelerações a uma das cinco grandezas.
  const colunas = [[0, 0], [(-2 * atrito) / r ** 2, (2 * atrito) / r], [0, m * g * l], [(2 * atrito) / r, -2 * atrito], [2 / r, -2]].map(([fx, fphi]) => resolver(0, fx, fphi));
  const bloco = [[0, 1, 0, 0, 0], colunas.map((c) => c[0]), [0, 0, 0, 1, 0], colunas.map((c) => c[1]), [0, 0, 0, 0, 0]].map((linha) => linha.map((v) => v * T));
  // Exponencial de matriz por série: T é pequeno, oito termos sobram.
  let termo = bloco.map((_, i) => bloco.map((__, j) => +(i === j))), soma = termo;
  for (let n = 1; n < 9; n++) {
    termo = mult(termo, bloco).map((linha) => linha.map((v) => v / n));
    soma = soma.map((linha, i) => linha.map((v, j) => v + termo[i][j]));
  }
  return { A: soma.slice(0, 4).map((l5) => l5.slice(0, 4)), B: soma.slice(0, 4).map((l5) => [l5[4]]) };
}

/** Ganhos do LQR pela regra de Bryson: desvios aceitos de x, v, φ, ω e do torque. */
export function lqr(desvios, esforco, { A, B } = discreto()) {
  const At = transp(A), Bt = transp(B), R = 1 / esforco ** 2;
  let P = desvios.map((d, i) => desvios.map((_, j) => (i === j ? 1 / d ** 2 : 0))), K;
  const Q = P;
  // Riccati por repetição: é a iteração de valor do capítulo 8.3.
  for (let n = 0; n < 6000; n++) {
    const PA = mult(P, A), S = R + mult(Bt, mult(P, B))[0][0];
    K = mult(Bt, PA)[0].map((v) => v / S);
    const BtPA = K.map((v) => v * S), novo = mult(At, PA).map((linha, i) => linha.map((v, j) => v - BtPA[i] * K[j] + Q[i][j]));
    const mudou = Math.abs(novo[0][0] - P[0][0]) > 1e-10 * novo[0][0];
    // Sem forçar a simetria, o arredondamento cresce junto com o modo instável.
    P = novo.map((linha, i) => linha.map((v, j) => (v + novo[j][i]) / 2));
    if (!mudou && n > 50) break;
  }
  return K;
}
