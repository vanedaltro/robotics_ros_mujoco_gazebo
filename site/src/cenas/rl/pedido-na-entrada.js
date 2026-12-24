import { br, limitar } from '../palco.js';

export const descricao = 'Dois carrinhos recebem a mesma ordem: ir até a bandeira. O laranja tem uma rede que não vê o pedido e fica no meio. O turquesa vê o pedido e vai até a bandeira.';
export const dica = 'Arraste a bandeira de um lado para o outro. O laranja nem reage: para ele, nada mudou. Depois peça 3 m, fora da faixa de treino.';
export const opcoes = { camera: [0, -4.7, 1.9], alvo: [0, 0, 0.25], proporcao: 1.6 };

// Pesos que o programa do capítulo 8.14 achou: posição, pedido e velocidade.
const CEGA = [-1.96, 0, -1.03], INFORMADA = [-4.12, 4.08, -2.42], H = 0.05, S = 0.6; // S: a pista aparece encolhida, para caber na tela

/** Um passo de 0,05 s do carrinho do capítulo, com a rede de três pesos. */
export function passo({ x, v }, pedido, [a, b, c]) {
  const forca = Math.tanh(a * x + b * pedido + c * v), nova = v + forca * H;
  return { x: x + nova * H, v: nova, forca };
}

export default function (p) {
  const { COR, THREE } = p; p.piso(9, 25);
  const carros = [[0.7, CEGA, COR.laranja, 'não vê o pedido'], [-0.7, INFORMADA, COR.turquesa, 'vê o pedido']].map(([y, pesos, cor, nome]) => {
    const trilho = p.caixote(4.5, 0.06, 0.02, COR.risco), carro = p.adicionar(new THREE.Group()), caixa = p.caixote(0.5, 0.36, 0.2, cor); trilho.position.set(0, y, 0.01); caixa.position.z = 0.24;
    const rodas = [[-0.15, 0.2], [0.15, 0.2], [-0.15, -0.2], [0.15, -0.2]].map(([a, b]) => { const r = p.roda(0.1, 0.05, COR.claro); r.position.set(a, b, 0.1); return r; });
    carro.add(caixa, ...rodas); p.rotulo(nome, [-2.2, y, 0.62], cor).center.set(0, 0.5);
    const mastro = p.caixote(0.03, 0.03, 0.8, COR.claro), pano = p.caixote(0.3, 0.02, 0.18, COR.amarelo), bandeira = p.adicionar(new THREE.Group()); mastro.position.z = 0.4; pano.position.set(0.16, 0, 0.7); bandeira.add(mastro, pano); bandeira.position.y = y + 0.3;
    return { y, pesos, carro, rodas, bandeira, forca: p.seta([0, 0, 0], [1, 0, 0], COR.claro, 0.025), e: null };
  });
  const pedido = p.faixa('Pedido', { min: -3, max: 3, passo: 0.1, valor: 0.8, unidade: 'm' });
  const l0 = p.leitura('Sem ver o pedido'), l1 = p.leitura('Vendo o pedido');
  p.inicio(() => { for (const c of carros) c.e = { x: 0, v: 0, forca: 0 }; });
  p.fisica(H, () => { for (const c of carros) c.e = passo(c.e, pedido.valor, c.pesos); });
  p.quadro(() => {
    for (const c of carros) {
      const x = S * limitar(c.e.x, -3.6, 3.6); c.carro.position.set(x, c.y, 0); c.bandeira.position.x = S * pedido.valor; c.rodas.forEach((r) => { r.rotation.y = x / 0.1; });
      c.forca.mover([x, c.y - 0.26, 0.24], [x + 0.9 * c.e.forca, c.y - 0.26, 0.24]);
    }
    l0(`parou em ${br(carros[0].e.x, 2)} m`); l1(`${br(carros[1].e.x, 2)} m`);
  });
}
