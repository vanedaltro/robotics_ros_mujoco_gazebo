import { br, rk4 } from '../palco.js';

export const descricao = 'Duas barras presas por uma junta com motor voam depois de um salto. O ponto laranja é o centro de massa e a linha tracejada é a parábola que ele segue.';
export const dica = 'Aumente o motor: as barras giram uma contra a outra, e o centro não sai da parábola. Depois dê giro na partida e veja que o motor não tira esse giro.';
export const opcoes = { camera: [0.75, -5.2, 1.5], alvo: [0.6, 0, 1.45], proporcao: 1.35 };

// Corpo de 3 kg e perna de 1 kg, barras de 0,6 m, como no capítulo.
const G = 9.81, M = [3, 1], L = 0.6, I = M.map((m) => (m * L * L) / 12), VOO = 0.7, LENTO = 0.25;
const GRAU = Math.PI / 180, TOTAL = M[0] + M[1];

/** Aceleração de x, z e ângulo de cada barra. A junta entra como vínculo: resolve o par de forças nela. */
function aceleracao(q, v, torque) {
  const meio = L / 2, d1 = [Math.cos(q[2]), Math.sin(q[2])], d2 = [Math.cos(q[5]), Math.sin(q[5])], n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]];
  // A força da junta na barra 1 é f; na barra 2, −f. As duas pontas têm de acelerar juntas.
  const w1 = -torque / I[0], w2 = torque / I[1];
  const b = [0, 1].map((k) => meio * n1[k] * w1 + meio * n2[k] * w2 - meio * d1[k] * v[2] ** 2 - meio * d2[k] * v[5] ** 2);
  const A = [0, 1].map((r) => [0, 1].map((c) => (r === c ? 1 / M[0] + 1 / M[1] : 0) + meio * meio * ((n1[r] * n1[c]) / I[0] + (n2[r] * n2[c]) / I[1])));
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0], f = [-(b[0] * A[1][1] - b[1] * A[0][1]) / det, -(A[0][0] * b[1] - A[1][0] * b[0]) / det];
  return [f[0] / M[0], f[1] / M[0] - G, w1 + (meio * (n1[0] * f[0] + n1[1] * f[1])) / I[0], -f[0] / M[1], -f[1] / M[1] - G, w2 + (meio * (n2[0] * f[0] + n2[1] * f[1])) / I[1]];
}

/** O salto do capítulo. `giro` (rad/s) é a rotação das duas barras juntas na partida. Estado: posições, velocidades e tempo. */
export function criarSalto(motor, giro = 0) {
  const s = { x: [0, 2.5, 0, 0.6, 2.5, 0, 1, -0.15 * giro, giro, 1, 0.45 * giro, giro, 0] };
  const derivada = (x) => [...x.slice(6, 12), ...aceleracao(x, x.slice(6, 12), motor * Math.sin((2 * Math.PI * x[12]) / VOO)), 1];
  s.passo = (h) => { s.x = rk4(derivada, s.x, h); };
  s.centro = () => [0, 1].map((k) => (M[0] * s.x[k] + M[1] * s.x[3 + k]) / TOTAL);
  s.momento = () => {
    const c = s.centro(), u = [0, 1].map((k) => (M[0] * s.x[6 + k] + M[1] * s.x[9 + k]) / TOTAL);
    return [0, 1].reduce((H, i) => H + I[i] * s.x[8 + 3 * i] + M[i] * ((s.x[3 * i] - c[0]) * (s.x[7 + 3 * i] - u[1]) - (s.x[3 * i + 1] - c[1]) * (s.x[6 + 3 * i] - u[0])), 0);
  };
  return s;
}

export default function (p) {
  const { COR } = p;
  const corpo = p.caixote(L, 0.16, 0.12, COR.claro), perna = p.caixote(L, 0.1, 0.07, COR.turquesa), junta = p.roda(0.06, 0.2, COR.apagado), centro = p.bola(0.05, COR.laranja);
  const nomes = [p.rotulo('corpo, 3 kg'), p.rotulo('perna, 1 kg', [0, 0, 0], COR.turquesa)];
  p.linha(Array.from({ length: 36 }, (_, i) => { const t = i / 50; return [0.15 + t, 0, 2.5 - (G * t * t) / 2]; }), COR.apagado, 2, { tracejada: true });
  const caminho = p.linha([], COR.laranja, 3); p.rotulo('parábola do centro', [0.62, 0, 2.68], COR.apagado);
  const motor = p.faixa('Motor da junta', { min: 0, max: 0.6, passo: 0.05, valor: 0.3, unidade: 'N·m', aoMudar: () => p.recomecar() });
  const giro = p.faixa('Giro na partida', { min: 0, max: 4, passo: 0.5, valor: 0, unidade: 'rad/s', aoMudar: () => p.recomecar() });
  const lc = p.leitura('Corpo girou'), lp = p.leitura('Perna girou'), lh = p.leitura('Momento angular');
  let salto, rastro, espera;
  p.inicio(() => { salto = criarSalto(motor.valor, giro.valor); rastro = [[0.15, 0, 2.5]]; espera = 0; });
  p.fisica(0.004, (h) => {
    if (salto.x[12] >= VOO - 1e-6) { espera += h; if (espera > 2) p.recomecar(); return; }
    salto.passo(h * LENTO); const [x, z] = salto.centro(); if (Math.round(salto.x[12] * 1000) % 10 === 0) rastro.push([x, 0, z]);
  });
  p.quadro(() => {
    const { x } = salto, [cx, cz] = salto.centro();
    [corpo, perna].forEach((b, i) => { b.position.set(x[3 * i], 0, x[3 * i + 1]); b.rotation.y = -x[3 * i + 2]; nomes[i].position.set(x[3 * i] + (i ? 0.42 : -0.42), 0, x[3 * i + 1] + (i ? 0.12 : -0.12)); });
    junta.position.set(x[0] + (L / 2) * Math.cos(x[2]), 0, x[1] + (L / 2) * Math.sin(x[2])); centro.position.set(cx, -0.14, cz);
    caminho.pontos(rastro.map(([a, , c]) => [a, -0.14, c]));
    lc(`${br(x[2] / GRAU, 0)}°`); lp(`${br(x[5] / GRAU, 0)}°`); lh(`${br(salto.momento(), 3)} kg·m²/s`);
  });
}
