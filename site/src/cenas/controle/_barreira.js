// A barreira e a rede do capítulo 5.16, com as mesmas contas do escudo.py.
export const DT = 0.05, A = 2, V = 1.5, R = 0.6, META = [2, 0], FREIO = 0.8 * A, ALFA = 2, MARGEM = 0.03;
const limite = (s) => Math.min(Math.sqrt(2 * FREIO * Math.max(s, 0)), s / (2 * DT));
export function barreira([x, y], [vx, vy], [ux, uy]) {
  const d = Math.hypot(x, y), nx = x / d, ny = y / d, s = d - R - MARGEM, rad = vx * nx + vy * ny, curva = (vx * vx + vy * vy - rad * rad) / d, un = ux * nx + uy * ny;
  const piso = (1 - ALFA * DT) * (limite(s) + rad); let min = A, baixo = -A; for (let i = 0; i < 20; i++) { const m = (baixo + min) / 2, nova = rad + DT * m; if (limite(s + DT * nova + (DT * DT * curva) / 2) + nova + DT * curva >= piso) min = m; else baixo = m; }
  const f = Math.max(-A, Math.min(A, Math.max(un, min))), lx = ux - un * nx, ly = uy - un * ny, cabe = Math.min(1, Math.sqrt(A * A - f * f) / Math.max(Math.hypot(lx, ly), 1e-9));
  return [f * nx + cabe * lx, f * ny + cabe * ly];
}
export function rede(w, [x, y], [vx, vy]) {
  const d = Math.hypot(x, y), e = [x / 2, y / 2, vx, vy, x / d, y / d], u = [w[108], w[109]];
  for (let j = 0; j < 12; j++) { let s = w[72 + j]; for (let i = 0; i < 6; i++) s += e[i] * w[12 * i + j]; const m = Math.tanh(s); u[0] += m * w[84 + 2 * j]; u[1] += m * w[85 + 2 * j]; }
  const a = u.map((v) => A * Math.tanh(v)), t = Math.max(1, Math.hypot(...a) / A); return [a[0] / t, a[1] / t];
}
export function andar(p, v, u) { const w = [v[0] + DT * u[0], v[1] + DT * u[1]], t = Math.max(1, Math.hypot(...w) / V), n = [w[0] / t, w[1] / t]; return [[p[0] + DT * n[0], p[1] + DT * n[1]], n]; }
