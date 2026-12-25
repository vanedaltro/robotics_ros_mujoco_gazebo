import { W, V } from './_pesos.js';

const N = 32, FAIXA = [0.1, 0.4, 0.1, 1.5];
const maior = (a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
/** Expoente do menor passo 2^e em que o maior valor ainda cabe. */
export const passo = (m, bits) => Math.ceil(Math.log2(m / (2 ** (bits - 1) - 1)));
const arredonda = (v, bits, s) => { const topo = 2 ** (bits - 1); return Math.min(topo - 1, Math.max(-topo, Math.round(v / s))) * s; };
/** O 2^k que deixa os pesos de cada entrada com tamanho parecido. */
const NIVEL = (() => {
  const m = FAIXA.map((_, i) => maior(W[0].slice(i * N, i * N + N))), o = [...m].sort((a, b) => a - b), meio = (o[1] + o[2]) / 2;
  return m.map((v) => 2 ** Math.round(Math.log2(v / meio)));
})();

/** Rede do capítulo 9.15 com pesos de `bits` e sinais de 16 bits. bits = 32 devolve a original. */
export function redeQuantizada(bits, nivelada) {
  const escala = nivelada ? NIVEL : [1, 1, 1, 1], exata = bits >= 32;
  const pesos = [W[0].map((w, k) => w / escala[Math.floor(k / N)]), W[1], W[2]].map((w) => { if (exata) return w; const s = 2 ** passo(maior(w), bits); return w.map((v) => arredonda(v, bits, s)); });
  const se = 2 ** passo(maior(FAIXA.map((f, i) => 3.8 * f * escala[i])), 16);
  const a = new Float64Array(N), b = new Float64Array(N);
  return (estado) => {
    const x = estado.map((v, i) => (exata ? v : arredonda(v * escala[i], 16, se)));
    let y = V[2][0];
    for (let j = 0; j < N; j++) { let s = V[0][j]; for (let i = 0; i < 4; i++) s += x[i] * pesos[0][i * N + j]; a[j] = s > 0 ? s : 0; }
    for (let j = 0; j < N; j++) { let s = V[1][j]; for (let i = 0; i < N; i++) s += a[i] * pesos[1][i * N + j]; b[j] = s > 0 ? s : 0; y += b[j] * pesos[2][j]; }
    return Math.min(1, Math.max(-1, y));
  };
}
