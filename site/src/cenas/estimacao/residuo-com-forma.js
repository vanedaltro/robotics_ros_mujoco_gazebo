import { br } from '../palco.js';
import { rms, sorteador } from './_comum.js';

export const descricao = 'Medidas de torque de um motor em várias velocidades e a curva do modelo, com atrito viscoso e atrito seco. Um segundo gráfico mostra o que sobra: o resíduo de cada medida.';
export const dica = 'Ajuste só o viscoso e olhe o resíduo: ele salta quando a velocidade troca de sinal. Ajuste os dois e ele vira chuvisco. Depois meça só a ±3 rad/s e mexa no atrito seco.';
export const opcoes = { plano: true, altura: 3, alvo: [0, 0, 0.02], proporcao: 1.35 };
export const estatica = true;

export const VERDADE = { b: 0.05, c: 0.12, vs: 0.5, ruido: 0.012 };
const modelo = (w, b, c) => b * w + c * Math.tanh(w / VERDADE.vs);
export function medidas(variadas = true) { const s = sorteador(41); return Array.from({ length: 48 }, (_, i) => { const w = variadas ? -6 + (12 * (i + 0.5)) / 48 : i % 2 ? 3 : -3; return [w, modelo(w, VERDADE.b, VERDADE.c) + s.normal(0, VERDADE.ruido)]; }); }
/** Mínimos quadrados. `seco` entra na conta ou fica preso no valor dado. unico: false quando b e c não se separam. */
export function ajustar(dados, doisJuntos, c = 0) {
  let aa = 0, ab = 0, bb = 0, ya = 0, yb = 0; for (const [w, y] of dados) { const s = Math.tanh(w / VERDADE.vs); aa += w * w; ab += w * s; bb += s * s; ya += w * y; yb += s * y; }
  const det = aa * bb - ab * ab, unico = det > 1e-6 * aa * bb; return doisJuntos && unico ? { b: (bb * ya - ab * yb) / det, c: (aa * yb - ab * ya) / det, unico } : { b: (ya - c * ab) / aa, c, unico };
}

export default function (p) {
  const { COR } = p, L = 3.2, X = (w) => (w / 6.6) * (L / 2), zc = 0.72, zr = -0.95, Z = (t) => zc + t * 1.35, R = (r) => zr + Math.max(-0.42, Math.min(0.42, r * 1.75));
  for (const z of [zc, zr]) p.linha([[-L / 2, 0.1, z], [L / 2, 0.1, z]], COR.apagado, 1.5); p.linha([[0, 0.1, 0.05], [0, 0.1, 1.38]], COR.apagado, 1.5); p.linha([[0, 0.1, -1.4], [0, 0.1, -0.5]], COR.apagado, 1.5);
  p.rotulo('torque medido e modelo', [-L / 2, 0, 1.36]).center.set(0, 0.5); p.rotulo('resíduo (ampliado)', [-L / 2, 0, -0.4]).center.set(0, 0.5); p.rotulo('velocidade', [L / 2, 0, zc - 0.12]).center.set(1, 0.5);
  const pts = Array.from({ length: 48 }, () => p.bola(0.028, COR.laranja)), res = Array.from({ length: 48 }, () => p.bola(0.028, COR.laranja)), curva = p.linha([], COR.turquesa, 3);
  const muda = { aoMudar: atualizar }, ensaio = p.escolha('Ensaio', [['varias', 'Várias velocidades'], ['uma', 'Só ±3 rad/s']], muda), b = p.faixa('Atrito viscoso b', { min: 0, max: 0.12, passo: 0.001, valor: 0.03, unidade: 'N·m·s/rad', ...muda }), c = p.faixa('Atrito seco c', { min: 0, max: 0.3, passo: 0.005, valor: 0, unidade: 'N·m', ...muda });
  const usar = (dois) => { const r = ajustar(medidas(ensaio.valor === 'varias'), dois, dois ? c.valor : 0); b.definir(r.b); c.definir(r.c); atualizar(); }; p.botao('Ajustar só b', () => usar(false)); p.botao('Ajustar b e c', () => usar(true), { destaque: true });
  const lr = p.leitura('RMSE do resíduo'), lu = p.leitura('Dá para separar b e c?');
  function atualizar() {
    const d = medidas(ensaio.valor === 'varias'), sobra = d.map(([w, y]) => y - modelo(w, b.valor, c.valor)); d.forEach(([w, y], i) => { pts[i].position.set(X(w), -0.05, Z(y)); res[i].position.set(X(w), -0.05, R(sobra[i])); });
    curva.pontos(Array.from({ length: 133 }, (_, i) => { const w = -6.6 + i * 0.1; return [X(w), 0, Z(modelo(w, b.valor, c.valor))]; }).filter(([, , z]) => z > -0.15 && z < 1.4)); lr(`${br(rms(sobra), 3)} N·m`); lu(ajustar(d, true).unico ? 'sim' : 'não: muitas respostas'); p.desenhar();
  }
  atualizar();
}
