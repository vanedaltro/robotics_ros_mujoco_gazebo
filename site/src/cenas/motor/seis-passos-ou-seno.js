import { br } from '../palco.js';
import { G, comutar, corFase, montarMotor, torque, vetor } from './_motor.js';

export const descricao = 'O mesmo motor comandado de dois jeitos. Em seis passos, o campo pula de 60 em 60 graus e o torque ondula. Em seno, o campo gira liso, sempre a 90 graus do ímã.';
export const dica = 'Gire o ímã com a mão, no controle, e veja o campo pular. Depois troque para o seno: a linha do torque fica reta.';
export const opcoes = { camera: [1.6, -0.02, 6.6], alvo: [1.6, 0, 0], proporcao: 1.75, girar: false };
export const estatica = true;

const I = 10, N = 361;

export default function (p) {
  const { COR } = p, motor = montarMotor(p), cores = corFase(COR), campo = p.seta([0, 0, 0.36], [1, 0, 0.36], COR.turquesa, 0.045), ima = p.seta([0, 0, 0.42], [1, 0, 0.42], COR.laranja, 0.04);
  let passos = true;
  // Gráficos deitados no plano da cena: x para a direita, y para cima.
  const X0 = 2.1, L = 2.9, alto = (y0, h, [lo, hi]) => (g, v) => [X0 + (L * g) / 360, y0 + (h * (v - lo)) / (hi - lo), 0.2], ei = alto(-1.35, 1.15, [-12, 12]), et = alto(0.35, 1.15, [0, 0.7]);
  p.linha([ei(0, 0), ei(360, 0)], COR.risco, 1.5); p.linha([et(0, 0), et(360, 0)], COR.risco, 1.5); p.rotulo('torque', [X0 + 0.3, 1.72, 0.2], COR.laranja); p.rotulo('correntes', [X0 + 0.45, 0.02, 0.2], COR.claro); p.rotulo('uma volta elétrica', [X0 + L / 2, -1.62, 0.2], COR.apagado);
  const ci = cores.map((c) => p.linha([], c, 2.5)), ct = p.linha([], COR.laranja, 3), agora = p.linha([], COR.claro, 1.5, { tracejada: true });
  const a = p.faixa('Ângulo do ímã', { min: 0, max: 360, passo: 1, valor: 20, unidade: '°', aoMudar: mostrar }), modo = p.escolha('Comando', [['6', 'seis passos'], ['s', 'seno']], { aoMudar: (v) => { passos = v === '6'; curvas(); mostrar(); } });
  const lg = p.leitura('Do ímã ao campo'), lt = p.leitura('Torque com 10 A'), lo = p.leitura('Ondulação');
  function curvas() {
    const g = Array.from({ length: N }, (_, k) => k), T = g.map((x) => torque((x + 1e-6) * G, comutar((x + 1e-6) * G, I, passos)));
    ci.forEach((c, k) => c.pontos(g.map((x) => ei(x, comutar((x + 1e-6) * G, I, passos)[k])))); ct.pontos(g.map((x, k) => et(x, T[k])));
    const fino = Array.from({ length: 3600 }, (_, k) => { const x = (k + 0.5) * 0.1 * G; return torque(x, comutar(x, I, passos)); }), media = fino.reduce((s, v) => s + v, 0) / fino.length; lo(`${br((100 * (Math.max(...fino) - Math.min(...fino))) / media, 0)}%`);
  }
  function mostrar() {
    const r = (a.valor + 1e-6) * G, i = comutar(r, I, passos), [x, y] = vetor(i), m = Math.hypot(x, y); motor.mostrar(r, i.map((v) => v / I));
    campo.mover([0, 0, 0.36], [(1.2 * x) / m, (1.2 * y) / m, 0.36]); ima.mover([0, 0, 0.42], [0.85 * Math.cos(r), 0.85 * Math.sin(r), 0.42]);
    agora.pontos([ei(a.valor, -12), et(a.valor, 0.7)]); lg(`${br((((Math.atan2(y, x) - r) / G) % 360 + 360) % 360, 0)}°`); lt(`${br(torque(r, i), 3)} N·m`); p.desenhar();
  }
  curvas(); mostrar();
}
