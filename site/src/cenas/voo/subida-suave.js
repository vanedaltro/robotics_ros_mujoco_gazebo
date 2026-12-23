import { br, limitar, rk4 } from '../palco.js';
import { montarDrone } from './_comum.js';

export const descricao = 'Um drone sobe um metro. A curva pedida aparece em laranja e o caminho voado, em turquesa, com o tempo correndo para a direita.';
export const dica = 'Diminua o tempo da subida. Abaixo de 0,875 s, frear pede mais que a gravidade: os motores quase param e o drone passa do ponto.';
export const opcoes = { camera: [0.3, -3, 1.35], alvo: [0.48, 0, 0.55] };

const M = 1.2, G = 9.81, KF = 1.2e-5, TAU = 0.05, OMEGA_MAX = 950, LARGURA = 2.6;
export const PAIRADO = Math.sqrt((M * G) / (4 * KF));

export function referencia(t, T) {
  const s = Math.min(t / T, 1);
  return [35 * s ** 4 - 84 * s ** 5 + 70 * s ** 6 - 20 * s ** 7, (140 * s ** 3 * (1 - s) ** 3) / T, (420 * s ** 2 * (1 - s) ** 2 * (1 - 2 * s)) / T ** 2];
}
export const derivada = (T) => ([z, v, rot, t]) => {
  const [alvo, alvoV, alvoA] = referencia(t, T);
  const empuxo = Math.max(0, M * (G + alvoA + 12 * (alvo - z) + 6 * (alvoV - v)));
  return [v, (4 * KF * rot * rot) / M - G, (limitar(Math.sqrt(empuxo / (4 * KF)), 0, OMEGA_MAX) - rot) / TAU, 1];
};

export default function (p) {
  const { COR } = p;
  const drone = montarDrone(p, 0.16), pedida = p.linha([], COR.laranja, 3, { tracejada: true }), voada = p.linha([], COR.turquesa, 4), alvo = p.bola(0.03, COR.laranja);
  p.linha([[-0.75, 0, 0], [LARGURA - 0.75, 0, 0]], COR.apagado, 1.5); p.linha([[-0.75, 0, 1], [LARGURA - 0.75, 0, 1]], COR.apagado, 1.5);
  p.rotulo('0 m', [-0.92, 0, 0]); p.rotulo('1 m', [-0.92, 0, 1]);
  let x, pontos, erro, menor, duracao;
  const T = p.faixa('Tempo da subida', { min: 0.4, max: 3, passo: 0.05, valor: 1.5, unidade: 's', aoMudar: () => p.recomecar() });
  const maior = p.leitura('Maior erro'), rotacao = p.leitura('Rotação agora'), minima = p.leitura('Menor rotação');
  const emX = (t) => -0.75 + (LARGURA * t) / duracao;

  p.inicio(() => {
    x = [0, 0, PAIRADO, 0]; pontos = []; erro = 0; menor = PAIRADO; duracao = T.valor + 1.5;
    const curva = Array.from({ length: 101 }, (_, i) => { const t = (duracao * i) / 100; return [emX(t), 0.02, referencia(t, T.valor)[0]]; });
    pedida.pontos(curva); voada.pontos([]);
  });
  p.fisica(0.005, (h) => {
    if (x[3] >= duracao) { if ((x[3] += h) > duracao + 1.5) p.recomecar(); return; }
    x = rk4(derivada(T.valor), x, h);
    erro = Math.max(erro, Math.abs(referencia(x[3], T.valor)[0] - x[0])); menor = Math.min(menor, x[2]);
    pontos.push([emX(x[3]), 0, x[0]]);
  });
  p.quadro((_, dt) => {
    const t = Math.min(x[3], duracao);
    drone.grupo.position.set(emX(t), 0, x[0]); drone.girar(dt, Array(4).fill(x[2]));
    alvo.position.set(emX(t), -0.05, referencia(t, T.valor)[0]);
    if (x[3] < duracao) voada.pontos(pontos.filter((_, i) => i % 3 === 0));
    maior(`${br(erro * 1000, 1)} mm`); rotacao(`${br(x[2], 0)} rad/s`); minima(`${br(menor, 0)} rad/s`);
  });
}
