import { br } from '../palco.js';

export const descricao = 'Duas setas emendadas em um plano quadriculado. Cada uma é uma coluna da matriz multiplicada por um comando. A ponta da soma precisa chegar ao anel, que marca a força pedida.';
export const dica = 'Leve a ponta branca até o anel. Comece pelo comando 2: é o único que mexe em Fy. A grade torta mostra aonde os comandos inteiros chegam.';
export const opcoes = { plano: true, altura: 9.2, alvo: [0.9, 0, 2] };
export const estatica = true;

const ALVOS = [[3, 4], [-1, 4]];

export default function (p) {
  const { COR, THREE } = p;
  for (let k = -5; k <= 7; k++) p.linha([[k, 0.5, -2], [k, 0.5, 6]], COR.chao, 1.5);
  for (let k = -2; k <= 6; k++) p.linha([[-5, 0.5, k], [7, 0.5, k]], k % 2 ? COR.chao : COR.risco, 1.5);
  for (let k = -5; k <= 5; k++) p.linha([[k - 1, 0.4, -2], [k + 3, 0.4, 6]], COR.risco, 1.5);
  p.linha([[-5, 0.3, 0], [7, 0.3, 0]], COR.apagado, 2); p.linha([[0, 0.3, -2], [0, 0.3, 6]], COR.apagado, 2);
  p.rotulo('Fx (N)', [6.6, 0, -0.35]); p.rotulo('Fy (N)', [-0.65, 0, 6.15]);

  const anel = p.malha(new THREE.TorusGeometry(0.3, 0.07, 12, 40).rotateX(Math.PI / 2), COR.laranja), nome = p.rotulo('pedido', [0, 0, 0], COR.laranja);
  const um = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.07), dois = p.seta([0, 0, 0], [1, 0, 2], COR.azul, 0.07), soma = p.seta([0, 0, 0], [1, 0, 1], COR.claro, 0.05);
  const n1 = p.rotulo('u₁ · coluna 1', [0, 0, 0], COR.turquesa), n2 = p.rotulo('u₂ · coluna 2', [0, 0, 0], COR.azul);

  let alvo = ALVOS[0];
  const u1 = p.faixa('Comando u₁', { min: -4, max: 4, passo: 0.1, valor: 2, aoMudar: atualizar });
  const u2 = p.faixa('Comando u₂', { min: -1, max: 3, passo: 0.1, valor: 1, aoMudar: atualizar });
  p.botao('Pedir (−1, 4) N', (b) => { alvo = ALVOS[1 - ALVOS.indexOf(alvo)]; b.textContent = alvo === ALVOS[0] ? 'Pedir (−1, 4) N' : 'Pedir (3, 4) N'; atualizar(); });
  const forca = p.leitura('Força (Fx; Fy)'), falta = p.leitura('Falta para o pedido');

  function atualizar() {
    const a = u1.valor, b = u2.valor, x = a + b, z = 2 * b, d = Math.hypot(x - alvo[0], z - alvo[1]), chegou = d < 0.05;
    um.mover([0, 0, 0], [a, 0, 0]); dois.mover([a, 0, 0], [x, 0, z]); soma.mover([0, -0.2, 0], [x, -0.2, z]);
    n1.position.set(a / 2, 0, -0.4); n1.visible = Math.abs(a) > 0.3; n2.position.set(a + b / 2 + 1.35, 0, z / 2 - 0.1); n2.visible = Math.abs(b) > 0.3;
    anel.position.set(alvo[0], -0.3, alvo[1]); nome.position.set(alvo[0] + (alvo[0] > 0 ? 0.2 : -0.2), 0, alvo[1] + 0.65);
    anel.material.emissive.setHex(chegou ? COR.laranja : 0); anel.scale.setScalar(chegou ? 1.35 : 1);
    nome.texto(chegou ? 'chegou!' : 'pedido');
    forca(`(${br(x, 1)}; ${br(z, 1)}) N`); falta(chegou ? 'nada: é esse' : `${br(d, 2)} N`);
    p.desenhar();
  }
  atualizar();
}
