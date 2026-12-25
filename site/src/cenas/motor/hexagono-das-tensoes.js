import { br } from '../palco.js';
import { BATERIA, FASES, G, corFase } from './_motor.js';

export const descricao = 'Um hexágono com seis setas, uma para cada combinação das chaves. A tensão pedida fica entre duas delas. Ao lado, três barras mostram quanto tempo cada fase fica ligada em um período do PWM.';
export const dica = 'Gire o pedido e veja as barras se revezarem. Aumente a tensão até passar do círculo: o pedido não cabe mais em toda direção.';
export const opcoes = { plano: true, altura: 3.6, alvo: [1.4, 0, 0], proporcao: 1.75 };
export const estatica = true;

const ESC = 1.35 / ((2 / 3) * BATERIA), LIVRE = BATERIA / Math.sqrt(3); // cena por volt; raio do círculo inscrito

export default function (p) {
  const { COR } = p, cores = corFase(COR), canto = (k, r = 1.35) => [r * Math.cos((k * Math.PI) / 3), 0, r * Math.sin((k * Math.PI) / 3)];
  const nomes = ['A', 'AB', 'B', 'BC', 'C', 'AC'];
  p.linha(Array.from({ length: 7 }, (_, k) => canto(k)), COR.risco, 2); p.linha(Array.from({ length: 97 }, (_, k) => [LIVRE * ESC * Math.cos((k * Math.PI) / 48), 0, LIVRE * ESC * Math.sin((k * Math.PI) / 48)]), COR.apagado, 1.5, { tracejada: true });
  nomes.forEach((n, k) => { p.rotulo(n, canto(k, 1.52), COR.apagado); p.seta([0, 0, 0], canto(k), COR.risco, 0.014); });
  const usa = [0, 1].map(() => p.seta([0, -0.1, 0], [1, -0.1, 0], COR.turquesa, 0.028)), pedido = p.seta([0, -0.2, 0], [1, -0.2, 0], COR.laranja, 0.035);
  const X0 = 2.15, L = 2.2, barras = cores.map((c, k) => { const z = 0.75 - 0.62 * k; p.linha([[X0, 0.1, z], [X0 + L, 0.1, z]], COR.risco, 9); p.rotulo('ABC'[k], [X0 - 0.17, 0, z], c); return { z, l: p.linha([], c, 9) }; });
  p.rotulo('tempo ligada', [X0 + L / 2, 0, 1.2], COR.apagado);
  const ang = p.faixa('Direção pedida', { min: 0, max: 360, passo: 1, valor: 25, unidade: '°', aoMudar: mostrar }), v = p.faixa('Tensão pedida', { min: 0, max: 16, passo: 0.1, valor: 10, unidade: 'V', aoMudar: mostrar });
  const lm = p.leitura('Mistura'), lp = p.leitura('Parada, sem puxar'), lc = p.leitura('Cabe?');
  function mostrar() {
    const a = (ang.valor % 360) * G, k = Math.floor(a / (Math.PI / 3)) % 6, r = a - (k * Math.PI) / 3, m = (Math.sqrt(3) * v.valor) / BATERIA; // frações das duas vizinhas
    let t1 = m * Math.sin(Math.PI / 3 - r), t2 = m * Math.sin(r); const soma = t1 + t2, cabe = soma <= 1 + 1e-9; if (!cabe) { t1 /= soma; t2 /= soma; }
    const p1 = canto(k).map((x) => x * t1), p2 = canto(k + 1).map((x) => x * t2), fim = [p1[0] + p2[0], -0.1, p1[2] + p2[2]]; usa[0].mover([0, -0.1, 0], [p1[0], -0.1, p1[2]]); usa[1].mover([p1[0], -0.1, p1[2]], fim);
    pedido.mover([0, -0.2, 0], [v.valor * ESC * Math.cos(a), -0.2, v.valor * ESC * Math.sin(a)]); pedido.children.forEach((o) => o.material.color.set(cabe ? COR.laranja : COR.vermelho));
    const f = FASES.map((x) => (cabe ? v.valor : v.valor / soma) * Math.cos(a - x)), meio = (Math.max(...f) + Math.min(...f)) / 2; barras.forEach(({ z, l }, i) => { const d = 0.5 + (f[i] - meio) / BATERIA; l.pontos(d > 0.004 ? [[X0 + (L * (1 - d)) / 2, 0, z], [X0 + (L * (1 + d)) / 2, 0, z]] : []); });
    lm(`${br(100 * t1, 0)}% ${nomes[k]} + ${br(100 * t2, 0)}% ${nomes[(k + 1) % 6]}`); lp(`${br(100 * Math.max(0, 1 - t1 - t2), 0)}% do tempo`); lc(!cabe ? 'não, faltou tensão' : v.valor <= LIVRE ? 'em qualquer direção' : 'só nesta direção'); p.desenhar();
  }
  mostrar();
}
