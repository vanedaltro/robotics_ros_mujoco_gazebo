// O MPC do capítulo 7.9 sem SciPy: 12 comandos de 10 ms, com o custo final do LQR.
import { discreto, lqr } from './_lqr.js';
import { FISICA, resolver } from './modelo.js';

const { m, M, r, l, b, g } = FISICA, rad = Math.PI / 180;
export const T = 0.01, N = 12;
const Q = [1 / 0.05 ** 2, 1 / 0.2 ** 2, 1 / (3 * rad) ** 2, 1], R = 1 / 0.0125 ** 2;
const mult = (A, B) => A.map((linha) => B[0].map((_, j) => linha.reduce((s, v, k) => s + v * B[k][j], 0)));
const transp = (A) => A[0].map((_, j) => A.map((linha) => linha[j]));

const { A, B } = discreto(T), K = lqr([0.05, 0.2, 3 * rad, 1], 0.0125, { A, B });
/** Custo que falta depois do horizonte: soma de tudo que o LQR ainda pagaria. */
const P = (() => {
  const fecha = A.map((linha, i) => linha.map((v, j) => v - B[i][0] * K[j])), passo = Q.map((q, i) => Q.map((_, j) => (i === j ? q : 0) + R * K[i] * K[j]));
  let soma = passo, termo = passo;
  for (let n = 0; n < 4000; n++) { termo = mult(transp(fecha), mult(termo, fecha)); soma = soma.map((linha, i) => linha.map((v, j) => v + termo[i][j])); }
  return soma;
})();

const potencias = [A.map((_, i) => A.map((__, j) => +(i === j)))];
for (let i = 0; i < N; i++) potencias.push(mult(A, potencias[i]));
const vetor = (Mx, z) => Mx.map((linha) => linha.reduce((s, v, k) => s + v * z[k], 0));
const efeito = potencias.map((Mx) => vetor(Mx, B.map((x) => x[0])));

/** Estados previstos pelo modelo linear depois de cada comando. */
export function preverLinear(z0, u) {
  return u.map((_, i) => vetor(potencias[i + 1], z0).map((v, c) => v + u.slice(0, i + 1).reduce((s, uj, j) => s + uj * efeito[i - j][c], 0)));
}
const peso = (i) => (i === N - 1 ? P : Q.map((q, a) => Q.map((_, c) => (a === c ? q : 0))));
export function custo(z0, u) {
  return preverLinear(z0, u).reduce((s, z, i) => s + z.reduce((x, v, a) => x + v * vetor(peso(i), z)[a], 0), 0) + R * u.reduce((s, v) => s + v * v, 0);
}
// A tigela do custo, em u: u'Hu + 2 f(z0)'u + constante.
const H = Array.from({ length: N }, (_, a) => Array.from({ length: N }, (__, c) => {
  let s = a === c ? R : 0;
  for (let i = Math.max(a, c); i < N; i++) { const w = vetor(peso(i), efeito[i - c]); s += efeito[i - a].reduce((x, v, k) => x + v * w[k], 0); }
  return s;
}));
/** Plano ótimo com cada comando entre −limite e +limite: acerta um comando por vez até parar de mudar. */
export function planejar(z0, limite) {
  const f = Array.from({ length: N }, (_, a) => { let s = 0; for (let i = a; i < N; i++) { const w = vetor(peso(i), vetor(potencias[i + 1], z0)); s += efeito[i - a].reduce((x, v, k) => x + v * w[k], 0); } return s; });
  const u = new Array(N).fill(0);
  for (let volta = 0; volta < 20000; volta++) {
    let mudou = 0;
    for (let a = 0; a < N; a++) {
      const resto = f[a] + H[a].reduce((s, h, c) => s + (c === a ? 0 : h * u[c]), 0), novo = Math.max(-limite, Math.min(limite, -resto / H[a][a]));
      mudou = Math.max(mudou, Math.abs(novo - u[a])); u[a] = novo;
    }
    if (mudou < 1e-9) break;
  }
  return u;
}
/** Movimento com seno e cosseno, 10 instantes por comando. */
export function mover(z0, u) {
  const deriva = ([, v, phi, w], torque) => { const U = 2 * (torque - b * (v / r - w)), [a, alfa] = resolver(phi, U / r + m * l * Math.sin(phi) * w * w, m * g * l * Math.sin(phi) - U); return [v, a, w, alfa]; };
  let z = z0; const h = T / 10, lista = [z0];
  for (const torque of u) for (let n = 0; n < 10; n++) {
    const soma = (k, f) => z.map((v, i) => v + f * k[i]), k1 = deriva(z, torque), k2 = deriva(soma(k1, h / 2), torque), k3 = deriva(soma(k2, h / 2), torque), k4 = deriva(soma(k3, h), torque);
    z = z.map((v, i) => v + (h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) / 6); lista.push(z);
  }
  return lista;
}
