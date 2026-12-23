import { br } from '../palco.js';
import { GRAU, montarAviao } from './_comum.js';

export const descricao = 'Avião visto de cima, apontado para o leste. Três setas formam um triângulo: a velocidade no ar mais o vento dá a velocidade no solo.';
export const dica = 'O GPS vê a seta clara, sempre 14 m/s. A asa vê a turquesa. Em 0° o vento sopra para o norte; mude para o leste (90°) e compare as duas.';
export const opcoes = { camera: [1.1, -2.6, 4.1], alvo: [1.1, 0.05, 0] };
export const estatica = true;

const SOLO = 14, ESCALA = 0.2;

/** Nariz para o leste. direcao é para onde o vento sopra, em graus a partir do norte. */
export function dadosDoAr(vento, direcao) {
  const W = [vento * Math.sin(direcao * GRAU), vento * Math.cos(direcao * GRAU)], ar = [SOLO - W[0], -W[1]], V = Math.hypot(...ar);
  return { W, ar, V, beta: Math.asin(-ar[1] / V) / GRAU }; // a asa direita aponta para o sul
}

export default function (p) {
  const { COR } = p;
  p.piso(12, 24).position.z = -0.12;
  montarAviao(p).grupo.scale.setScalar(0.55);
  const solo = p.seta([0, 0, 0.1], [SOLO * ESCALA, 0, 0.1], COR.claro, 0.022), ar = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.022), vento = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.022);
  const nomes = [['no solo: 14 m/s', COR.claro], ['no ar', COR.turquesa], ['vento', COR.laranja]].map(([n, c]) => p.rotulo(n, [0, 0, 0.1], c));
  p.seta([-0.75, 0.75, 0], [-0.75, 1.2, 0], COR.apagado, 0.012); p.rotulo('norte', [-0.75, 1.36, 0]);
  const forca = p.faixa('Vento', { min: 0, max: 8, passo: 0.5, valor: 3, unidade: 'm/s', aoMudar: atualizar });
  const rumo = p.faixa('Sopra para', { min: 0, max: 350, passo: 10, valor: 0, casas: 0, unidade: '°', aoMudar: atualizar });
  const V = p.leitura('Velocidade no ar'), derrapagem = p.leitura('Derrapagem β');

  function atualizar() {
    const d = dadosDoAr(forca.valor, rumo.valor), ponta = [d.ar[0] * ESCALA, d.ar[1] * ESCALA, 0.1], fim = [SOLO * ESCALA, 0, 0.1];
    ar.mover([0, 0, 0.1], ponta); vento.mover(ponta, fim);
    const lado = d.ar[1] > 0 ? 1 : -1; // o rótulo do ar fica do lado de fora do triângulo
    nomes[0].position.set(fim[0] * 0.55, -lado * 0.17, 0.1); nomes[1].position.set(ponta[0] * 0.55, ponta[1] * 0.55 + lado * 0.2, 0.1);
    nomes[2].position.set((ponta[0] + fim[0]) / 2 + 0.32, (ponta[1] + fim[1]) / 2 + lado * 0.1, 0.1); nomes[2].visible = forca.valor > 0;
    V(`${br(d.V, 2)} m/s`); derrapagem(`${br(d.beta, 1)}°`);
    p.desenhar();
  }
  atualizar();
}
