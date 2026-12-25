// O avião didático de `aviao.py` (V10) em JavaScript: 12 estados, eixos da aviação (norte, leste, baixo).
// Estado: [N, E, D, u, v, w, rolagem, arfagem, rumo, p, q, r]. Comando: [profundor, aileron, leme, tração].
export const MASSA = 2, G = 9.81, PESO = MASSA * G;
const RHO = 1.225, S = 0.55, B = 2, C = 0.275, I = [0.28, 0.32, 0.5];

/** Forças da asa e do ar, momentos e o coeficiente de sustentação, para uma velocidade em relação ao ar. */
export function cargas([u, v, w], [p, q, r], [prof, ail, leme]) {
  const V = Math.hypot(u, v, w), alfa = Math.atan2(w, u), beta = Math.asin(v / V), [P, Q, Y] = [(p * B) / (2 * V), (q * C) / (2 * V), (r * B) / (2 * V)], qS = 0.5 * RHO * V * V * S;
  const CL = 0.25 + 4.8 * alfa + 3 * Q + 0.3 * prof, D = qS * (0.035 + 0.055 * CL * CL), L = qS * CL, Fy = qS * (-0.65 * beta - 0.08 * P + 0.25 * Y + 0.16 * leme);
  const [ca, sa, cb, sb] = [Math.cos(alfa), Math.sin(alfa), Math.cos(beta), Math.sin(beta)], x = -D * cb - Fy * sb;
  return {
    alfa, V, CL, L, D, forca: [ca * x + sa * L, -D * sb + Fy * cb, sa * x - ca * L],
    momento: [qS * B * (-0.12 * beta - 0.55 * P + 0.12 * Y + 0.17 * ail + 0.03 * leme), qS * C * (0.04 - 0.9 * alfa - 8 * Q - 1.1 * prof), qS * B * (0.18 * beta - 0.04 * P - 0.28 * Y + 0.02 * ail - 0.12 * leme)],
  };
}
export function derivada(x, comando) {
  const [, , , u, v, w, phi, theta, psi, p, q, r] = x, a = cargas([u, v, w], [p, q, r], comando), F = [a.forca[0] + comando[3], a.forca[1], a.forca[2]], M = a.momento;
  const [cf, sf, ct, st, cp, sp] = [Math.cos(phi), Math.sin(phi), Math.cos(theta), Math.sin(theta), Math.cos(psi), Math.sin(psi)], g = (q * sf + r * cf) / ct, b = st * sf * v + st * cf * w, l = cf * v - sf * w;
  return [cp * (ct * u + b) - sp * l, sp * (ct * u + b) + cp * l, -st * u + ct * (sf * v + cf * w),
    F[0] / MASSA - G * st - (q * w - r * v), F[1] / MASSA + G * ct * sf - (r * u - p * w), F[2] / MASSA + G * ct * cf - (p * v - q * u),
    p + st * g, q * cf - r * sf, g,
    (M[0] - (I[2] - I[1]) * q * r) / I[0], (M[1] - (I[0] - I[2]) * r * p) / I[1], (M[2] - (I[1] - I[0]) * p * q) / I[2]];
}
/** Estado e comando de um voo reto com velocidade V, trajetória gama, ângulo de ataque, profundor e tração. */
export const pontoDeVoo = (V, gama, alfa, prof, tracao) => [[0, 0, 0, V * Math.cos(alfa), 0, V * Math.sin(alfa), 0, alfa + gama, 0, 0, 0, 0], [prof, 0, 0, tracao]];
/** Acha ângulo de ataque, profundor e tração que zeram as acelerações, pelo método de Newton. */
export function equilibrio(V = 14, gama = 0) {
  const sobra = (z) => { const d = derivada(...pontoDeVoo(V, gama, ...z)); return [d[3], d[5], d[10]]; };
  let z = [0.01, 0, 2];
  for (let volta = 0; volta < 30; volta++) {
    const f = sobra(z), col = z.map((_, i) => { const m = [...z]; m[i] += 1e-6; return sobra(m).map((s, k) => (s - f[k]) / 1e-6); });
    const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - b[0] * (a[1] * c[2] - a[2] * c[1]) + c[0] * (a[1] * b[2] - a[2] * b[1]), d = det(...col);
    z = z.map((v, i) => v - det(...col.map((c, k) => (k === i ? f : c))) / d);
  }
  return z;
}
