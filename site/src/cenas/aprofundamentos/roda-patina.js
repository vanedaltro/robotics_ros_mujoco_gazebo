import { br, rk4 } from '../palco.js';

export const descricao = 'Um robô arranca com torque forte por 1,5 segundo e depois alivia. As duas barras no chão comparam a distância que o encoder conta com a que o robô andou. O gráfico mostra a força do pneu conforme ele escorrega.';
export const dica = 'Com atrito 0,3 a bolinha passa do pico: a roda dispara e o encoder mente. Alivie o torque até ela agarrar, ou suba o atrito.';
export const opcoes = { camera: [0.15, -4.6, 1.7], alvo: [0.05, 0, 0.75], proporcao: 1.5 };

const M = 20, R = 0.18, I = 0.32, N = M * 9.81, FORTE = 1.5, FIM = 4, LENTO = 0.35, D = 2.6;
/** Força do pneu (N) na fórmula do capítulo. */
export function forca(k, mu) { const s = 9 * k; return mu * N * Math.sin(1.6 * Math.atan(s - 0.3 * (s - Math.atan(s)))); }
export const escorrega = (v, w) => (R * w - v) / Math.max(Math.abs(v), Math.abs(R * w), 0.25);
/** Estado: velocidade do robô, rotação da roda, distância real e distância do encoder. */
export function passo(x, t, h, mu, torque) {
  return rk4(([v, w]) => { const F = forca(escorrega(v, w), mu); return [(F - 0.4 * v) / M, ((t < FORTE ? torque : 7) - R * F) / I, v, R * w]; }, x, h);
}

export default function (p) {
  const { COR } = p;
  const piso = p.piso(12, 24), robo = new p.THREE.Group(), r = R * D;
  const caixa = p.caixote(1.1, 0.5, 0.34, COR.claro); caixa.position.z = r + 0.2; robo.add(caixa);
  const rodas = [-0.36, 0.36].map((y) => { const g = p.roda(r, 0.16, COR.risco); for (let i = 0; i < 3; i++) { const b = p.caixote(2 * r * 0.92, 0.17, 0.05, COR.turquesa); b.rotation.y = (i * Math.PI) / 3; g.add(b); } g.position.set(0, y, r); robo.add(g); return g; });
  p.adicionar(robo); robo.position.x = 1;
  // Gráfico: escorregamento na horizontal, força na vertical.
  const X = (k) => -2.05 + 1.7 * k, Z = (F) => 0.62 + F / 170;
  p.linha([[X(0), 0.3, Z(190)], [X(0), 0.3, Z(0)], [X(1), 0.3, Z(0)]], COR.apagado, 2); p.rotulo('escorregamento', [X(0.62), 0.3, Z(-20)], COR.apagado); p.rotulo('força do pneu', [X(0.22), 0.3, Z(196)], COR.apagado);
  const curva = p.linha([], COR.turquesa, 3), pede = p.linha([], COR.laranja, 2, { tracejada: true }), ponto = p.bola(0.05, COR.laranja); p.rotulo('força para não patinar', [X(0.55), 0.3, Z(-52)], COR.laranja);
  const barras = [['encoder', COR.laranja, -0.8], ['trena', COR.turquesa, -1.35]].map(([n, cor, y]) => { const b = p.caixote(1, 0.12, 0.05, cor); b.position.set(0, y, 0.03); return { b, y, r: p.rotulo(n, [0, 0, 0], cor) }; });
  const mu = p.faixa('Atrito μ', { min: 0.2, max: 0.9, passo: 0.05, valor: 0.3, casas: 2, aoMudar: () => p.recomecar() });
  const torque = p.faixa('Torque da arrancada', { min: 5, max: 40, passo: 1, valor: 28, unidade: 'N·m', casas: 0, aoMudar: () => p.recomecar() });
  const lv = p.leitura('Robô'), lb = p.leitura('Borda da roda'), ld = p.leitura('Encoder diz / trena diz');
  let t, x, espera;
  p.inicio(() => { t = 0; x = [0, 0, 0, 0]; espera = 0; });
  p.fisica(0.002, (h) => { if (t >= FIM) { espera += h; if (espera > 2) p.recomecar(); return; } x = passo(x, t, h * LENTO, mu.valor, torque.valor); t += h * LENTO; });
  p.quadro(() => {
    const [v, w, s, e] = x, k = escorrega(v, w), pedida = (M * (t < FORTE ? torque.valor : 7)) / R / (M + I / (R * R));
    piso.position.x = -((s * D) % 0.5); rodas.forEach((g) => { g.rotation.y = e / R; }); robo.rotation.y = -0.012 * Math.min(4, forca(k, mu.valor) / 40);
    curva.pontos(Array.from({ length: 51 }, (_, i) => [X(i / 50), 0.3, Z(forca(i / 50, mu.valor))]));
    const alto = Z(Math.min(pedida, 185)); pede.pontos([[X(0), 0.3, alto], [X(1), 0.3, alto]]); ponto.position.set(X(Math.min(1, Math.max(0, k))), 0.26, Z(forca(k, mu.valor)));
    [e, s].forEach((d, i) => { const c = Math.max(0.001, d * 0.045), { b, y, r: rot } = barras[i]; b.scale.x = c; b.position.x = -1.55 + c / 2; rot.position.set(-1.55 + c + 0.3, y, 0.06); });
    lv(`${br(v, 2)} m/s`); lb(`${br(R * w, 2)} m/s`); ld(`${br(e, 1)} m / ${br(s, 1)} m`);
  });
}
