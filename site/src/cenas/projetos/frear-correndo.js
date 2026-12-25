import { br } from '../palco.js';
import { grafico, repetir } from '../controle/_comum.js';
import { EQUILIBRIO } from './_gravado.js';

export const descricao = 'O robô de pernas telescópicas, gravado no MuJoCo, anda até uma marca a 36 centímetros e passa dela. O leitor troca os pesos do controlador, o tempo da subida e o empurrão.';
export const dica = 'Olhe a roda na chegada: para frear, ela corre para a frente do tronco. Compare o segundo jeito, que muda o peso, com o último, que só pede com mais calma.';
export const opcoes = { plano: true, altura: 1.7, alvo: [0.27, 0, -0.04], proporcao: 1.35 };

const META = 0.36, DUR = 6.4, PASSO = 0.025;
/** Avanço, referência (m) e pitch (rad) no instante t. */
export function estado(caso, t) {
  const l = EQUILIBRIO[caso].linhas, k = Math.min(l.length - 2, Math.floor(t / PASSO)), f = Math.min(1, t / PASSO - k);
  return [0, 1, 2].map((i) => (l[k][i] * (1 - f) + l[k + 1][i] * f) / 1e4);
}

export default function (p) {
  const { COR, THREE } = p;
  p.linha([[-0.65, 0, 0], [1.2, 0, 0]], COR.apagado, 2);
  p.linha([[META, 0.2, 0], [META, 0.2, 0.66]], COR.laranja, 2, { tracejada: true }); p.rotulo('pedido: 36 cm', [META, 0, 0.7], COR.laranja);
  const robo = p.adicionar(new THREE.Group()), tronco = p.caixote(0.24, 0.1, 0.12, COR.turquesa), perna = p.caixote(0.045, 0.08, 0.36, COR.claro); perna.position.z = -0.2; robo.add(tronco, perna);
  const roda = p.roda(0.1, 0.05, COR.risco), raio = p.caixote(0.17, 0.06, 0.02, COR.claro); roda.position.z = raio.position.z = 0.1; roda.position.y = -0.05; raio.position.y = -0.06;
  const mao = p.seta([0, 0, 0], [0.1, 0, 0], COR.vermelho, 0.012), nMao = p.rotulo('', [0, 0, 0], COR.vermelho);
  const g = grafico(p, { em: [-0.45, 0, -0.78], largura: 1.45, altura: 0.6, t: [0, DUR], v: [0, 60] }), ref = g.curva(COR.laranja, 2, { tracejada: true }), andou = g.curva(COR.turquesa, 4), marca = g.marca(COR.claro, 0.014);
  p.rotulo('avanço em 6,4 s', [-0.45, 0, -0.11]).center.set(0, 0.5);
  const muda = { aoMudar: () => p.recomecar() }, jeito = p.escolha('O que você pede', [['original', 'Pesos do capítulo'], ['freio', 'Velocidade pesa 10 vezes mais'], ['posicao', 'Avanço pesa 100 vezes mais'], ['calma', 'Pesos do capítulo, subida em 3,9 s']], muda), forca = p.escolha('Empurrão aos 3,5 s', [['0', 'Nenhum'], ['8', '8 N'], ['40', '40 N']], muda);
  const lp = p.leitura('Foi até'), li = p.leitura('Inclinou até'), lt = p.leitura('Torque máximo');
  let caso;
  p.inicio(() => {
    caso = `${jeito.valor}-${forca.valor}`; const c = EQUILIBRIO[caso], pares = (i) => c.linhas.map((l, k) => [k * PASSO, l[i] / 100]).filter(([t]) => t <= DUR);
    ref.dados(pares(1)); andou.dados(pares(0)); lp(`${br(c.pico, 1)} cm`); li(`${br(c.pitch, 1)}°`); lt(`${br(c.torque, 2)} N·m`);
  });
  repetir(p, DUR, (t) => {
    const [x, , inc] = estado(caso, t), eixo = x - 0.4 * Math.sin(inc);
    robo.position.set(x, 0, 0.1 + 0.4 * Math.cos(inc)); robo.rotation.y = inc; roda.position.x = raio.position.x = eixo; raio.rotation.y = eixo / 0.1;
    const empurra = forca.valor !== '0' && t >= 3.5 && t < 4; // a força dura 0,1 s; a seta fica um pouco mais para dar tempo de ver
    mao.visible = nMao.visible = empurra; if (empurra) { const z = robo.position.z; mao.mover([x - 0.34, -0.1, z], [x - 0.13, -0.1, z]); nMao.texto(`${forca.valor} N`); nMao.position.set(x - 0.32, 0, z + 0.07); }
    marca.em(t, 100 * x);
  }, { pausa: 1.5 });
}
