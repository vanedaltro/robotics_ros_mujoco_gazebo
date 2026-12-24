// As três redes do capítulo 11.5 em JavaScript, na tarefa "qual é o diferente?": CNN, ViT e híbrida.
import { convoluir } from './_detector.js';
import { FOTOS, PESOS } from './_dados-vit.js';

const bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)), GRADE = 64;
export const fotos = FOTOS.map(({ dados, objetos, certa }) => ({ foto: Float32Array.from(bytes(dados), (v) => v / 255), objetos, certa }));
/** { nome da camada: Float32Array } */
export function carregar(nome) {
  const { camadas, dados } = PESOS[nome], q = new Int8Array(bytes(dados).buffer), r = {}; let k = 0;
  for (const [chave, n, escala] of camadas) r[chave] = Float32Array.from(q.subarray(k, (k += n)), (v) => v * escala);
  return r;
}
/** y = xW + b para cada ficha. x tem n fichas de tamanho e. */
function linear(x, n, W, b) {
  const s = b.length, e = W.length / s, y = new Float32Array(n * s);
  for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) { let v = b[j]; for (let k = 0; k < e; k++) v += W[j * e + k] * x[i * e + k]; y[i * s + j] = v; }
  return y;
}
function norma(x, n, g, b) {
  const d = g.length, y = new Float32Array(x.length);
  for (let i = 0; i < n; i++) { let m = 0, v = 0; for (let k = 0; k < d; k++) m += x[i * d + k] / d; for (let k = 0; k < d; k++) v += (x[i * d + k] - m) ** 2 / d; const s = Math.sqrt(v + 1e-5); for (let k = 0; k < d; k++) y[i * d + k] = (g[k] * (x[i * d + k] - m)) / s + b[k]; }
  return y;
}
function erf(x) { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; }
const gelu = (v) => 0.5 * v * (1 + erf(v / Math.SQRT2)), somar = (a, b) => a.map((v, i) => v + b[i]);

export function bloco(x, r, nome, cabecas = 4) {
  const n = GRADE, d = x.length / n, h = d / cabecas, L = (c, v) => linear(v, n, r[`${nome}.${c}.weight`], r[`${nome}.${c}.bias`]), N = (c, v) => norma(v, n, r[`${nome}.${c}.weight`], r[`${nome}.${c}.bias`]);
  const qkv = L('atencao.qkv', N('norma1', x)), junto = new Float32Array(n * d), pesos = new Float32Array(cabecas * n * n);
  for (let c = 0; c < cabecas; c++) for (let i = 0; i < n; i++) {
    const a = pesos.subarray((c * n + i) * n, (c * n + i + 1) * n); let teto = -1e9, soma = 0;
    for (let j = 0; j < n; j++) { let v = 0; for (let k = 0; k < h; k++) v += qkv[i * 3 * d + c * h + k] * qkv[j * 3 * d + d + c * h + k]; a[j] = v / Math.sqrt(h); teto = Math.max(teto, a[j]); }
    for (let j = 0; j < n; j++) soma += a[j] = Math.exp(a[j] - teto);
    for (let j = 0; j < n; j++) { a[j] /= soma; for (let k = 0; k < h; k++) junto[i * d + c * h + k] += a[j] * qkv[j * 3 * d + 2 * d + c * h + k]; }
  }
  const y = somar(x, L('atencao.junta', junto));
  return { x: somar(y, L('conta.2', L('conta.0', N('norma2', y)).map(gelu))), pesos };
}
/** Foto → { notas: 64 números, atencoes: [pesos de cada bloco] }. */
export function passar(nome, r, foto) {
  const atencoes = []; let x;
  if (nome === 'vit') { const p = new Float32Array(4096); for (let l = 0; l < 64; l++) for (let c = 0; c < 64; c++) p[((l >> 3) * 8 + (c >> 3)) * 64 + (l & 7) * 8 + (c & 7)] = foto[64 * l + c]; x = linear(p, 64, r['ficha.weight'], r['ficha.bias']); } else {
    const camadas = [[1, 8, 3, 1], [8, 16, 3, 2], [16, 24, 3, 2], [24, 24, 3, 2], ...(nome === 'cnn' ? [[24, 24, 3, 1], [24, 24, 3, 1], [24, 1, 1, 1]] : [])]; let n = 64; x = foto;
    camadas.forEach((c, i) => { const k = `${nome === 'cnn' ? '' : 'olhos.'}${2 * i}`; [x, n] = convoluir(x, n, c, { pesos: r[`${k}.weight`], vieses: r[`${k}.bias`] }, nome !== 'cnn' || i < 6); });
    if (nome === 'cnn') return { notas: x, atencoes };
    const f = new Float32Array(64 * 24); for (let c = 0; c < 24; c++) for (let i = 0; i < 64; i++) f[24 * i + c] = x[64 * c + i]; x = f;
  }
  x = somar(x, r.lugar);
  for (const b of nome === 'vit' ? ['blocos.0', 'blocos.1'] : ['bloco']) { const s = bloco(x, r, b); x = s.x; atencoes.push(s.pesos); }
  return { notas: linear(norma(x, 64, r['fim.0.weight'], r['fim.0.bias']), 64, r['fim.1.weight'], r['fim.1.bias']), atencoes };
}
export const maior = (v) => v.reduce((m, x, i) => (x > v[m] ? i : m), 0);
