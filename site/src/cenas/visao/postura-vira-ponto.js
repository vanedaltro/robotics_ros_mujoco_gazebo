import { doisMundos, livre, pontos, L, G, PARTIDA } from './_rrt.js';

export const descricao = 'À esquerda, um braço de duas juntas visto de cima, entre três obstáculos redondos. À direita, um mapa em que cada ponto é uma postura do braço: o ombro na horizontal, o cotovelo na vertical. As posturas que batem aparecem em cinza.';
export const dica = 'Mova as juntas e siga o ponto no mapa. Tente ir da postura inicial até ombro 95° e cotovelo 50° sem entrar no cinza.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, -0.05], proporcao: 2 };
export const estatica = true;

export default function (p) {
  const { COR } = p, { mapa, disco, braco } = doisMundos(p), bom = braco(COR.turquesa, 9), ruim = braco(COR.vermelho, 9), ponto = disco(0.05, COR.laranja), meta = disco(0.045, COR.amarelo); meta.position.set(...mapa([95 * G, 50 * G], -0.1)); p.rotulo('meta', mapa([95 * G, 84 * G], -0.2), COR.amarelo);
  const a = p.faixa('Ombro', { min: -180, max: 180, passo: 1, valor: PARTIDA[0] / G, unidade: '°', casas: 0, aoMudar: mostrar }), b = p.faixa('Cotovelo', { min: -150, max: 150, passo: 1, valor: PARTIDA[1] / G, unidade: '°', casas: 0, aoMudar: mostrar }), l = p.leitura('Esta postura'), r = p.leitura('Ponta até o ombro');
  function mostrar() { const q = [a.valor * G, b.valor * G], ok = livre(q); (ok ? bom : ruim)(q); (ok ? ruim : bom)(null); ponto.position.set(...mapa(q, -0.15)); l(ok ? 'livre' : 'bate'); const t = pontos(q)[2]; r(`${Math.round(100 * Math.hypot(...t))} cm`); p.desenhar(); }
  mostrar();
}
