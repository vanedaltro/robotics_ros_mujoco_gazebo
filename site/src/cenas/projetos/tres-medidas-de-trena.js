import { br, limitar } from '../palco.js';

export const descricao = 'Vista de cima de um quadrado de 1 metro. O tracejado é o caminho que o robô pensa que fez. A linha cheia é o que ele fez no chão, com as rodas e a bitola de verdade.';
export const dica = 'Mexa em um número de cada vez até o quadrado fechar. Que erro cada um deixa? Depois aperte o botão para ver a resposta da trena.';
export const opcoes = { plano: true, altura: 2.1, alvo: [0.5, 0, 0.42], proporcao: 1.35 };
export const estatica = true;

const CHAO = { e: 32.7, d: 32.3, bitola: 156 }, TRENA = { e: 32.55, d: 32.15, bitola: 155.2 }; // mm: o robô de verdade e o que a calibração do capítulo achou

/** Onde o robô passa quando o programa pensa que as medidas são `m`. */
export function quadrado(m) {
  let x = 0, y = 0, rumo = 0; const pontos = [[0, 0]];
  for (let lado = 0; lado < 4; lado++) for (const [metros, giro, partes] of [[1000, 0, 40], [0, Math.PI / 2, 12]]) {
    const e = ((metros - (giro * m.bitola) / 2) / m.e / partes) * CHAO.e, d = ((metros + (giro * m.bitola) / 2) / m.d / partes) * CHAO.d;
    for (let k = 0; k < partes; k++) { const meio = rumo + (d - e) / CHAO.bitola / 2; x += ((e + d) / 2000) * Math.cos(meio); y += ((e + d) / 2000) * Math.sin(meio); rumo += (d - e) / CHAO.bitola; pontos.push([x, y]); }
  }
  return { pontos, erro: Math.hypot(x, y), rumo: (rumo * 180) / Math.PI - 360 };
}

export default function (p) {
  const { COR } = p, lugar = ([x, y]) => [x, 0, limitar(y, -2, 3)];
  p.linha([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]].map(lugar), COR.apagado, 2, { tracejada: true });
  const caminho = p.linha([], COR.turquesa, 4), vao = p.linha([], COR.laranja, 3), largada = p.bola(0.025, COR.claro), fim = p.bola(0.032, COR.laranja), nota = p.rotulo('', [0.5, 0, 0.5], COR.claro);
  largada.position.set(0, -0.2, 0);
  const op = { passo: 0.01, unidade: 'mm', aoMudar: mostrar };
  const e = p.faixa('Raio da roda esquerda', { ...op, min: 31.5, max: 33.5, valor: 32.5 }), d = p.faixa('Raio da roda direita', { ...op, min: 31.5, max: 33.5, valor: 32.5 }), b = p.faixa('Bitola', { ...op, min: 146, max: 162, passo: 0.1, valor: 150 });
  const le = p.leitura('Acabou longe da largada'), lr = p.leitura('Rumo errado em');
  p.botao('Usar as medidas da trena', () => { e.definir(TRENA.e); d.definir(TRENA.d); b.definir(TRENA.bitola); mostrar(); }, { destaque: true });
  p.botao('Voltar ao que diz a caixa', () => { e.definir(32.5); d.definir(32.5); b.definir(150); mostrar(); });
  function mostrar() {
    const { pontos, erro, rumo } = quadrado({ e: e.valor, d: d.valor, bitola: b.valor }), ultimo = pontos.at(-1);
    caminho.pontos(pontos.map(lugar)); vao.pontos([lugar([0, 0]), lugar(ultimo)]); fim.position.set(ultimo[0], -0.3, ultimo[1]);
    nota.texto(erro < 0.02 ? 'fechou' : ''); le(`${br(100 * erro, 1)} cm`); lr(`${br(rumo, 1)}°`); p.desenhar();
  }
  mostrar();
}
