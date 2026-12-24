// O filtro de atitude do capítulo 6.8. Quatérnios [x, y, z, w] levam do corpo para o mundo, com z para cima.
export const vezes = ([a, b, c, d], [x, y, z, w]) => [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z];
export const inverso = ([x, y, z, w]) => [-x, -y, -z, w];
export const deVetor = (v) => { const n = Math.hypot(...v), k = n < 1e-9 ? 0.5 : Math.sin(n / 2) / n; return [v[0] * k, v[1] * k, v[2] * k, Math.cos(n / 2)]; };
export const paraVetor = (q) => { const s = q[3] < 0 ? -1 : 1, n = Math.hypot(q[0], q[1], q[2]), k = n < 1e-9 ? 2 : (2 * Math.atan2(n, s * q[3])) / n; return [0, 1, 2].map((i) => q[i] * k * s); };
export const girar = (q, v) => vezes(vezes(q, [...v, 0]), inverso(q)).slice(0, 3);
export const deAngulos = (rolagem, arfagem, rumo) => vezes(vezes(deVetor([0, 0, rumo]), deVetor([0, arfagem, 0])), deVetor([rolagem, 0, 0]));

const prod = (A, B) => A.map((l) => B[0].map((_, j) => l.reduce((s, a, k) => s + a * B[k][j], 0)));
const transp = (A) => A[0].map((_, j) => A.map((l) => l[j]));
const soma = (A, B) => A.map((l, i) => l.map((a, j) => a + B[i][j]));
const diag = (d) => d.map((v, i) => d.map((_, j) => (i === j ? v : 0)));
const inv3 = ([[a, b, c], [d, e, f], [g, h, i]]) => {
  const D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  return [[e * i - f * h, c * h - b * i, b * f - c * e], [f * g - d * i, a * i - c * g, c * d - a * f], [d * h - e * g, b * g - a * h, a * e - b * d]].map((l) => l.map((v) => v / D));
};
const chapeu = ([x, y, z]) => [[0, -z, y], [z, 0, -x], [-y, x, 0]];

/** Filtro de estado de erro com a referência de orientação completa: três erros de ângulo e três de viés. */
export function criarFiltro({ sigmaGiro = 0.002, sigmaRef = 0.005 } = {}) {
  const f = { q: [0, 0, 0, 1], vies: [0, 0, 0], P: diag([0.02, 0.02, 0.02, 0.01, 0.01, 0.01]) };
  f.prever = (medida, h) => {
    const w = medida.map((m, i) => m - f.vies[i]), S = chapeu(w), A = diag([1, 1, 1, 1, 1, 1]);
    for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) A[i][j] -= h * S[i][j]; A[i][3 + i] = -h; }
    f.q = vezes(f.q, deVetor(w.map((x) => x * h)));
    f.P = soma(prod(prod(A, f.P), transp(A)), diag([...Array(3).fill((sigmaGiro * h) ** 2), 1e-10, 1e-10, 1e-10]));
  };
  f.corrigir = (referencia) => {
    const r = paraVetor(vezes(inverso(f.q), referencia)), v = sigmaRef ** 2;
    const K = prod(f.P.map((l) => l.slice(0, 3)), inv3(f.P.slice(0, 3).map((l, i) => l.slice(0, 3).map((x, j) => x + (i === j ? v : 0)))));
    const c = K.map((l) => l.reduce((s, k, j) => s + k * r[j], 0)), M = diag([1, 1, 1, 1, 1, 1]); K.forEach((l, i) => l.forEach((k, j) => { M[i][j] -= k; }));
    f.q = vezes(f.q, deVetor(c.slice(0, 3))); f.vies = f.vies.map((b, i) => b + c[3 + i]);
    f.P = soma(prod(prod(M, f.P), transp(M)), prod(K, transp(K)).map((l) => l.map((x) => x * v)));
  };
  return f;
}
