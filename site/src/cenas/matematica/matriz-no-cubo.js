import { br } from '../palco.js';
import { amostrar, vidro } from './_comum.js';

export const descricao = 'Um cubo de lado 1 apoiado numa grade é deformado por uma matriz dois por dois. O volume dele é o determinante, e o cubo vira uma folha quando o determinante chega a zero.';
export const dica = 'Mexa em b: o cubo entorta e o volume não muda. Leve d a zero e o plano inteiro cai numa linha. Passe de zero e tudo aparece no espelho.';
export const opcoes = { camera: [3.2, -5, 4.4], alvo: [0.7, 0.6, 0.3] };
export const estatica = true;

export default function (p) {
  const { THREE, COR } = p;
  const quina = (z) => [[0, 0, z], [1, 0, z], [1, 1, z], [0, 1, z], [0, 0, z]];
  const arestas = (cor, largura) => [p.linha(quina(0), cor, largura), p.linha(quina(1), cor, largura), ...quina(0).slice(0, 4).map(([x, y]) => p.linha([[x, y, 0], [x, y, 1]], cor, largura))];
  arestas(COR.apagado, 1.2);

  // Tudo dentro do grupo passa pela matriz: o cubo, a grade e a letra desenhada no topo.
  const plano = p.adicionar(new THREE.Group());
  plano.matrixAutoUpdate = false;
  for (const k of amostrar(-2, 3, 5, Math.round)) plano.add(p.linha([[k, -2, 0], [k, 3, 0]], COR.risco, 1.3), p.linha([[-2, k, 0], [3, k, 0]], COR.risco, 1.3));
  const cubo = p.malha(new THREE.BoxGeometry(1, 1, 1), COR.turquesa, vidro(0.45)); cubo.position.set(0.5, 0.5, 0.5);
  plano.add(cubo, ...arestas(COR.claro, 2.5), p.linha([[0.3, 0.15, 1.01], [0.3, 0.85, 1.01], [0.75, 0.85, 1.01]], COR.claro, 5), p.linha([[0.3, 0.5, 1.01], [0.6, 0.5, 1.01]], COR.claro, 5));

  // Uma matriz que espelha inverte o lado da frente: sem isto as linhas somem com d negativo.
  plano.traverse((o) => { if (o.material) o.material.side = THREE.DoubleSide; });

  p.seta([0, 0, 0], [1, 0, 0], COR.amarelo, 0.035); p.rotulo('coluna 1', [1.35, -0.2, 0], COR.amarelo);
  const coluna = p.seta([0, 0, 0], [1, 2, 0], COR.laranja, 0.035), nome = p.rotulo('coluna 2', [0, 0, 0], COR.laranja);

  const b = p.faixa('b (em cima, à direita)', { min: -2, max: 2, passo: 0.1, valor: 1, aoMudar: atualizar });
  const d = p.faixa('d (embaixo, à direita)', { min: -2, max: 2, passo: 0.1, valor: 2, aoMudar: atualizar });
  const matriz = p.leitura('Matriz, por linhas'), det = p.leitura('Determinante = volume'), volta = p.leitura('Dá para desfazer?');

  function atualizar() {
    const B = b.valor, D = d.valor;
    // Com d = 0 a matriz não tem inversa, e a luz precisa dela: usa-se uma folha finíssima no desenho.
    plano.matrix.set(1, B, 0, 0, 0, D || 1e-4, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    plano.matrixWorldNeedsUpdate = true;
    cubo.material.color.set(D > 0 ? COR.turquesa : D < 0 ? COR.laranja : COR.vermelho);
    coluna.mover([0, 0, 0.01], [B, D, 0.01]); nome.position.set(B * 1.12, D * 1.12 + (D < 0 ? -0.1 : 0.1), 0);
    matriz(`(1; ${br(B, 1)}) e (0; ${br(D, 1)})`);
    det(br(D, 1));
    volta(D > 0 ? 'Sim' : D < 0 ? 'Sim, e está espelhado' : 'Não: virou uma folha');
    p.desenhar();
  }
  atualizar();
}
