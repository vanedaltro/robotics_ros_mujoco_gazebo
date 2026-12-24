// O VTOL dos capítulos V18 e V19 em JavaScript: o mesmo corpo, o mesmo ar e o mesmo piloto do Python.
// Eixos norte, leste e baixo; quatérnios [x, y, z, w] levam do corpo para o mundo.
import { limitar } from '../palco.js';

export const MASSA = 2, G = 9.81, PESO = MASSA * G, TETO = 8, INERCIA = [0.18, 0.32, 0.43];
/** Rotores: dianteiro direito, traseiro direito, traseiro esquerdo, dianteiro esquerdo. */
export const FRENTE = [0.36, -0.36, -0.36, 0.36], DIREITA = [0.32, 0.32, -0.32, -0.32], REACAO = [0.035, -0.035, 0.035, -0.035];

const soma = (a, b, k = 1) => a.map((v, i) => v + k * b[i]), cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vezes = ([a, b, c, d], [x, y, z, w]) => [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z];
const inverso = ([x, y, z, w]) => [-x, -y, -z, w];
const girar = (q, v) => vezes(vezes(q, [...v, 0]), inverso(q)).slice(0, 3);
const deVetor = (v) => { const n = Math.hypot(...v), k = n < 1e-9 ? 0.5 : Math.sin(n / 2) / n; return [v[0] * k, v[1] * k, v[2] * k, Math.cos(n / 2)]; };
const paraVetor = (q) => { const s = q[3] < 0 ? -1 : 1, n = Math.hypot(q[0], q[1], q[2]), k = n < 1e-9 ? 2 : (2 * Math.atan2(n, s * q[3])) / n; return [q[0] * k * s, q[1] * k * s, q[2] * k * s]; };
const deAngulos = (rolagem, arfagem, rumo) => vezes(vezes(deVetor([0, 0, rumo]), deVetor([0, arfagem, 0])), deVetor([rolagem, 0, 0]));
export const rolagemDe = ([x, y, z, w]) => Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y));

/** Força que cada rotor deveria fazer. A inversa da mistura sai de cabeça porque as linhas são perpendiculares. */
export const ideal = (tracao, [mx, my, mz]) => FRENTE.map((f, i) => (tracao - mx / DIREITA[i] + my / f + mz / REACAO[i]) / 4);
export const obter = (f) => [f.reduce((a, b) => a + b), -f.reduce((a, v, i) => a + v * DIREITA[i], 0), f.reduce((a, v, i) => a + v * FRENTE[i], 0), f.reduce((a, v, i) => a + v * REACAO[i], 0)];
export const cortar = (f) => f.map((v) => limitar(v, 0, TETO));
/** Atende tração, rolagem e arfagem; a guinada fica com o que sobrar. */
export function comPrioridade(tracao, [mx, my, mz]) {
  const base = ideal(tracao, [mx, my, 0]), extra = ideal(0, [0, 0, mz]);
  const cabe = Math.min(1, ...extra.map((e, i) => (e > 0 ? (TETO - base[i]) / e : e < 0 ? base[i] / -e : 1)));
  return cortar(base.map((b, i) => b + Math.max(0, cabe) * extra[i]));
}

function forcaDoAr([u, v, w]) {
  const Q = 0.5 * 1.225 * 0.55 * (u * u + v * v + w * w), a = Math.atan2(w, Math.max(0.5, u)), b = Math.atan2(v, Math.max(0.5, Math.hypot(u, w)));
  const CL = limitar(0.25 + 4.8 * a, -0.8, 1.15), L = Q * CL, D = Q * (0.045 + 0.065 * CL * CL), s = Math.sin(a), c = Math.cos(a);
  return [[L * s - D * c, -0.55 * Q * b, -L * c - D * s], Q];
}
const rampa = (t, t0, d) => { const s = limitar((t - t0) / d, 0, 1); return [s * s * (3 - 2 * s), (6 * s * (1 - s)) / d]; };
export function missao(t) {
  const [a, da] = rampa(t, 3, 12), [b, db] = rampa(t, 27, 14), [c, dc] = rampa(t, 16, 10), V = 13 * (a - b), dV = 13 * (da - db), rumo = 0.65 * c, dRumo = 0.65 * dc;
  const h = [Math.cos(rumo), Math.sin(rumo), 0], l = [-h[1], h[0], 0];
  return { vel: h.map((x) => V * x), acel: h.map((x, i) => dV * x + V * dRumo * l[i]), rumo, dRumo, l };
}
export const rajadaEm = (t, pico) => pico * Math.sin(Math.PI * limitar((t - 18) / 6, 0, 1)) ** 2;

/** Voa os 46 s e devolve um retrato a cada 0,05 s. */
export function voar({ rajada = 1, inclina = true, dt = 0.005 } = {}) {
  let p = [0, 0, 0], v = [0, 0, 0], q = [0, 0, 0, 1], w = [0, 0, 0], pedida = [0, 0, 0], rotores = Array(4).fill(PESO / 4), helice = 0;
  const diario = [];
  for (let k = 0; k < Math.round(46 / dt); k++) {
    const t = k * dt, m = missao(t), volta = inverso(q), noCorpo = girar(volta, soma(v, [0, rajadaEm(t, rajada), 0], -1)), [ar, Q] = forcaDoAr(noCorpo);
    const acel = m.acel.map((a, i) => a + [0.55, 0.55, 4][i] * (pedida[i] - p[i]) + [1.4, 1.4, 3][i] * (m.vel[i] - v[i]));
    const rolagem = inclina ? limitar(Math.atan2(acel[0] * m.l[0] + acel[1] * m.l[1], G - acel[2]), -0.42, 0.42) : 0;
    const arfagem = limitar(noCorpo[0] / 8, 0, 1) * limitar(((0.8 * PESO) / Math.max(Q, 1) - 0.25) / 4.8, -0.04, 0.085);
    const falta = paraVetor(vezes(volta, deAngulos(rolagem, arfagem, m.rumo))), giroCerto = girar(volta, [0, 0, m.dRumo]), Jw = w.map((x, i) => x * INERCIA[i]), g = cruz(w, Jw);
    const momento = falta.map((f, i) => INERCIA[i] * (64 * f - 15 * (w[i] - giroCerto[i])) + g[i]);
    const forca = soma(girar(volta, [MASSA * acel[0], MASSA * acel[1], MASSA * (acel[2] - G)]), ar, -1), asa = momento.map((x, i) => limitar(x, -Q * [0.025, 0.025, 0.012][i], Q * [0.025, 0.025, 0.012][i]));
    const comando = cortar(ideal(-forca[2], soma(momento, asa, -1))), [tracao, ...mr] = obter(rotores);
    if (k % Math.round(0.05 / dt) === 0) diario.push({ t, p, pedida, q, rotores, tracao, asa: -ar[2], V: Math.hypot(...v), vento: rajadaEm(t, rajada) });
    const F = [ar[0] + helice, ar[1], ar[2] - tracao], M = soma(asa, mr), dw = (x) => { const c = cruz(x, x.map((y, i) => y * INERCIA[i])); return M.map((y, i) => (y - c[i]) / INERCIA[i]); };
    const meio = soma(w, dw(w), dt / 2), a = soma([0, 0, G], girar(vezes(q, deVetor(meio.map((x) => (x * dt) / 2))), F), 1 / MASSA);
    p = p.map((x, i) => x + dt * v[i] + (dt * dt * a[i]) / 2); v = soma(v, a, dt); q = vezes(q, deVetor(meio.map((x) => x * dt))); w = soma(w, dw(meio), dt);
    rotores = rotores.map((f, i) => f + (comando[i] - f) * (1 - Math.exp(-dt / 0.12))); helice += (limitar(forca[0], -6, 12) - helice) * (1 - Math.exp(-dt / 0.2));
    pedida = soma(pedida, missao(t + dt / 2).vel, dt);
  }
  return diario;
}
/** Do mundo norte-leste-baixo para o palco, que usa z para cima. */
export const noPalco = ([n, e, d]) => [n, -e, -d];
export const giroNoPalco = ([x, y, z, w]) => [x, -y, -z, w];

/** O avião didático com quatro rotores nas posições do capítulo. */
export function montarVtol(p, aviao) {
  const { COR } = p, helices = FRENTE.map((x, i) => { const h = p.caixote(0.3, 0.03, 0.012, COR.claro); h.position.set(x, -DIREITA[i], 0.12); aviao.grupo.add(h); return h; });
  for (const y of [0.32, -0.32]) { const b = p.caixote(0.8, 0.03, 0.03, COR.apagado); b.position.set(0, y, 0.09); aviao.grupo.add(b); }
  return (dt, forcas) => { helices.forEach((h, i) => { h.rotation.z += (i % 2 ? 1 : -1) * 9 * Math.sqrt(Math.max(0, forcas[i])) * dt; }); };
}
