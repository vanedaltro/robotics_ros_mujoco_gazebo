// O filtro de partículas do capítulo 6.9: mesma casa, mesmo laser e mesmas contas de casa.py e particulas.py.
export const PAREDES = [[0, 0, 10, 0], [10, 0, 10, 6], [10, 6, 0, 6], [0, 6, 0, 0], [0, 3.6, 1.2, 3.6], [2, 3.6, 4.6, 3.6], [5.4, 3.6, 10, 3.6], [0, 2.4, 1.2, 2.4], [2, 2.4, 8, 2.4], [8.8, 2.4, 10, 2.4], [3.4, 3.6, 3.4, 6], [7.4, 3.6, 7.4, 6], [4.4, 0, 4.4, 2.4], [6.6, 0, 6.6, 2.4], [0.6, 4.8, 1.2, 4.8], [7.4, 0.8, 8, 0.8], [3, 0.8, 3, 1.6]];
export const RAIOS = 16, INICIO = [1.6, 5.4, 0];
const PONTOS = [[1.6, 5.4], [1.6, 3], [5, 3], [5, 4.8], [5, 3], [8.4, 3], [8.4, 1.4], [8.4, 3], [1.6, 3], [1.6, 1.2]], ALCANCE = 8, PI = Math.PI;

const X1 = Float64Array.from(PAREDES, (w) => w[0]), Y1 = Float64Array.from(PAREDES, (w) => w[1]), EX = Float64Array.from(PAREDES, (w) => w[2] - w[0]), EY = Float64Array.from(PAREDES, (w) => w[3] - w[1]);
/** Distância de cada raio até a primeira parede. Roda milhares de vezes por passo: por isso as contas ficam em listas simples. */
export function laser(x, y, t, saida) {
  for (let r = 0; r < RAIOS; r++) {
    const a = t - PI + (2 * PI * r) / RAIOS, dx = Math.cos(a), dy = Math.sin(a); let perto = ALCANCE;
    for (let i = 0; i < X1.length; i++) {
      const det = dx * EY[i] - dy * EX[i]; if (det < 1e-9 && det > -1e-9) continue;
      const fx = X1[i] - x, fy = Y1[i] - y, longe = (fx * EY[i] - fy * EX[i]) / det; if (longe <= 0 || longe >= perto) continue;
      const lugar = (fx * dy - fy * dx) / det; if (lugar >= 0 && lugar <= 1) perto = longe;
    }
    saida[r] = perto;
  }
  return saida;
}

export function passeio() {
  let rumo = 0; const saida = [];
  for (let i = 1; i < PONTOS.length; i++) {
    const dx = PONTOS[i][0] - PONTOS[i - 1][0], dy = PONTOS[i][1] - PONTOS[i - 1][1], d = Math.hypot(dx, dy), falta = ((((Math.atan2(dy, dx) - rumo + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI;
    const giros = Math.ceil(Math.abs(falta) / (PI / 6) - 1e-9), passos = Math.ceil(d / 0.2 - 1e-9);
    for (let k = 0; k < giros; k++) saida.push([0, falta / giros]);
    for (let k = 0; k < passos; k++) saida.push([d / passos, 0]);
    rumo += falta;
  }
  return saida;
}
export const andar = ([x, y, t], [passo, giro]) => [x + passo * Math.cos(t + giro), y + passo * Math.sin(t + giro), t + giro];
/** O que o robô mede em um passo: odometria e laser, com o erro de cada um. */
export const medir = (verdade, [passo, giro], sorte) => ({ passo: passo + sorte.normal(0, 0.1 * Math.abs(passo) + 0.005), giro: giro + sorte.normal(0, 0.1 * Math.abs(giro) + 0.01), raios: laser(...verdade, new Float64Array(RAIOS)).map((d) => d + sorte.normal(0, 0.05)) });

export class Filtro {
  constructor(n, sorte, socorro = null) { this.n = n; this.sorte = sorte; this.socorro = socorro; this.p = new Float64Array(3 * n); this.w = new Float64Array(n).fill(1 / n); this.lenta = null; this.raios = new Float64Array(RAIOS); this.espalhar(n); }
  espalhar(k) { for (let i = 0; i < k; i++) this.p.set([this.sorte.uniforme(0, 10), this.sorte.uniforme(0, 6), this.sorte.uniforme(-PI, PI)], 3 * i); }
  passo({ passo, giro, raios }) {
    const { n, p, w, sorte } = this; let geral = 0;
    for (let i = 0; i < n; i++) {
      const t = p[3 * i + 2] + giro + sorte.normal(0, 0.1 * Math.abs(giro) + 0.01), d = passo + sorte.normal(0, 0.1 * Math.abs(passo) + 0.005), x = p[3 * i] + d * Math.cos(t), y = p[3 * i + 1] + d * Math.sin(t);
      p[3 * i] = x; p[3 * i + 1] = y; p[3 * i + 2] = t;
      if (x <= 0 || x >= 10 || y <= 0 || y >= 6) w[i] *= 1e-12;
      else { laser(x, y, t, this.raios); let s = 0; for (let r = 0; r < RAIOS; r++) s += Math.exp(-0.5 * Math.min(((this.raios[r] - raios[r]) / 0.4) ** 2, 9)); w[i] *= (s / RAIOS) ** 2; }
      geral += w[i];
    }
    let quadrados = 0; for (let i = 0; i < n; i++) { w[i] /= geral; quadrados += w[i] ** 2; }
    const novas = this.socorro ? this.quantasNovas(geral) : 0;
    if (novas || 1 / quadrados < n / 2) { this.roleta(); this.espalhar(novas); }
  }
  roleta() {
    const { n, p, w } = this, q = new Float64Array(3 * n), r = this.sorte.uniforme(); let j = 0, soma = w[0];
    for (let i = 0; i < n; i++) { while (soma < (i + r) / n && j < n - 1) soma += w[++j]; q.set(p.subarray(3 * j, 3 * j + 3), 3 * i); }
    this.p = q; w.fill(1 / n);
  }
  quantasNovas(geral) {
    if (this.lenta === null) this.lenta = this.rapida = geral;
    this.lenta += 0.03 * (geral - this.lenta); this.rapida += 0.3 * (geral - this.rapida);
    const queda = Math.max(0, 1 - this.rapida / this.lenta);
    if (this.socorro === 'pitada') return Math.floor(this.n * queda);
    if (queda < 0.5) return 0;
    this.lenta = null; return this.n;
  }
  palpite() {
    const votos = new Float64Array(240), { n, p, w } = this; let m = 0;
    for (let i = 0; i < n; i++) { const a = Math.floor(2 * p[3 * i]), b = Math.floor(2 * p[3 * i + 1]); if (a >= 0 && a < 20 && b >= 0 && b < 12) votos[12 * a + b] += w[i]; }
    votos.forEach((v, i) => { if (v > votos[m]) m = i; });
    const cx = (Math.floor(m / 12) + 0.5) / 2, cy = ((m % 12) + 0.5) / 2; let s = 0, x = 0, y = 0;
    for (let i = 0; i < n; i++) if (Math.hypot(p[3 * i] - cx, p[3 * i + 1] - cy) < 0.7) { s += w[i]; x += w[i] * p[3 * i]; y += w[i] * p[3 * i + 1]; }
    return [x / Math.max(s, 1e-300), y / Math.max(s, 1e-300)];
  }
}
