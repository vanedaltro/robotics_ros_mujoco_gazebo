// Ajudas que se repetem nas cenas da Parte 1.

/** Pontos de uma curva: amostrar(0, 1, 50, (t) => [x, y, z]). */
export const amostrar = (de, ate, n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(de + ((ate - de) * i) / n));

/** Chapa translúcida: não esconde o que está atrás dela. */
export const vidro = (opacity = 0.35) => ({ transparent: true, opacity, depthWrite: false, side: 2 });

export const rad = (graus) => (graus * Math.PI) / 180;
export const graus = (r) => (r * 180) / Math.PI;
