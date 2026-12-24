// Ajuda das cenas de microcontrolador.

/** Texto preso à esquerda do ponto, para tabelas e eixos. */
export const etiqueta = (p, texto, pos, cor) => { const r = p.rotulo(texto, pos, cor); r.center.set(0, 0.5); return r; };

/** Onda quadrada: trechos [instante, nível] viram pontos em (x(t), z(nível)). */
export function onda(trechos, fim, x, z) {
  const pontos = [];
  trechos.forEach(([t, nivel], i) => {
    const ate = trechos[i + 1]?.[0] ?? fim;
    if (t > fim) return;
    pontos.push([x(t), 0, z(nivel)], [x(Math.min(ate, fim)), 0, z(nivel)]);
  });
  return pontos;
}

export const bits = (byte) => Array.from({ length: 8 }, (_, k) => (byte >> (7 - k)) & 1);
export const hexa = (v) => `0x${v.toString(16).toUpperCase().padStart(2, '0')}`;
