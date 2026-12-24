// Filtros do capítulo 5.8, a 1000 leituras por segundo. Cada um devolve passo(x) com memória própria.
const FS = 1000;

export function biquad([b0, b1, b2], [a1, a2]) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const f = { b: [b0, b1, b2], a: [a1, a2] };
  f.passo = (x) => { const y = f.b[0] * x + f.b[1] * x1 + f.b[2] * x2 - f.a[0] * y1 - f.a[1] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
  return f;
}

/** Butterworth de ordem 2, pela transformação bilinear. */
export function passaBaixa(corte) {
  const k = Math.tan((Math.PI * corte) / FS), d = 1 + Math.SQRT2 * k + k * k, b = (k * k) / d;
  return biquad([b, 2 * b, b], [(2 * (k * k - 1)) / d, (1 - Math.SQRT2 * k + k * k) / d]);
}

export function coeficientesRejeita(hz, raio) {
  const c = 2 * Math.cos((2 * Math.PI * hz) / FS), g = (1 - raio * c + raio * raio) / (2 - c);
  return [[g, -g * c, g], [-raio * c, raio * raio]];
}

export function rejeita(hz, raio = 0.97) {
  const f = biquad(...coeficientesRejeita(hz, raio));
  f.mira = (novo) => { [f.b, f.a] = coeficientesRejeita(novo, raio); };
  return f;
}
