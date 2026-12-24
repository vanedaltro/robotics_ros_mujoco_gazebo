import { br } from '../palco.js';
import { GRAU, montarDrone } from '../voo/_comum.js';
import { deAngulos, girar, inverso } from './_atitude.js';

export const descricao = 'O mesmo drone visto de dois jeitos. À esquerda, você olha de fora, e o "em cima" fica parado. À direita, você está preso ao drone, atrás dele, e o que se mexe é a seta que o acelerômetro sente.';
export const dica = 'Mexa na rolagem e na arfagem: a seta da direita anda. Agora mexa só no rumo: o drone da esquerda gira, e a seta da direita não sai do lugar.';
export const opcoes = { camera: [-5.2, 0, 2.1], alvo: [0, 0, 0.25], proporcao: 1.45 };
export const estatica = true;

export default function (p) {
  const { COR } = p, X = 1.35, fora = montarDrone(p, 0.6), dentro = montarDrone(p, 0.6);
  fora.grupo.position.y = X; dentro.grupo.position.y = -X;
  p.seta([0, X, 0.1], [0, X, 1.45], COR.laranja, 0.03);
  const sentida = p.seta([0, -X, 0], [0, -X, 1], COR.laranja, 0.03), rastro = p.linha([], COR.risco, 1.5, { tracejada: true });
  p.rotulo('visto de fora', [0, X, -0.95], COR.claro); p.rotulo('visto de dentro', [0, -X, -0.95], COR.claro);
  const faixa = (nome, valor, max) => p.faixa(nome, { min: -max, max, passo: 1, valor, unidade: '°', aoMudar: mostrar });
  const rolagem = faixa('Rolagem', 20, 60), arfagem = faixa('Arfagem', 0, 60), rumo = faixa('Rumo', 0, 180);
  const lx = p.leitura('Acelerômetro, frente'), ly = p.leitura('Esquerda'), lz = p.leitura('Cima');
  function mostrar() {
    const q = deAngulos(rolagem.valor * GRAU, arfagem.valor * GRAU, rumo.valor * GRAU), s = girar(inverso(q), [0, 0, 1]);
    fora.grupo.quaternion.set(...q); sentida.mover([0, -X, 0], [1.45 * s[0], 1.45 * s[1] - X, 1.45 * s[2]]); rastro.pontos([[0, -X, 0], [0, -X, 1.45]]);
    [lx, ly, lz].forEach((l, i) => l(`${br(9.81 * s[i] + 0, 2)} m/s²`)); p.desenhar();
  }
  mostrar();
}
