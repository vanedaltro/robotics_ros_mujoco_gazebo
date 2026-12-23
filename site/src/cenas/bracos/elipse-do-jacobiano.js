import { br } from '../palco.js';
import { braco2R } from './_comum.js';

export const descricao = 'Um braço de dois elos com a elipse de velocidades da ponta. A elipse achata quando o cotovelo estica.';
export const dica = 'Estique o cotovelo e a elipse vira um risco: a direção do pedido sumiu e as taxas disparam. O amortecimento salva o motor, mas a ponta para de obedecer.';
export const opcoes = { proporcao: 1.35, camera: [1.15, -2.3, 3.3], alvo: [1.15, 0, 0] };
export const estatica = true;

const ESCALA = 0.4; // metros de seta por m/s
const LAMBDA = 0.2;

/** Colunas do Jacobiano na postura simétrica do capítulo, a = −b/2. */
export const colunas = (b) => [[0, 2 * Math.cos(b / 2)], [-Math.sin(b / 2), Math.cos(b / 2)]];

/** Taxas das juntas para a velocidade pedida: (JᵀJ + λ²I) q̇ = Jᵀv. Com λ = 0, é a inversa pura. */
export function taxas(b, [vx, vy], lambda) {
  const [c1, c2] = colunas(b), ponto = (u, w) => u[0] * w[0] + u[1] * w[1];
  const m11 = ponto(c1, c1) + lambda ** 2, m22 = ponto(c2, c2) + lambda ** 2, m12 = ponto(c1, c2), det = m11 * m22 - m12 ** 2;
  const r1 = ponto(c1, [vx, vy]), r2 = ponto(c2, [vx, vy]);
  return [(m22 * r1 - m12 * r2) / det, (m11 * r2 - m12 * r1) / det];
}

/** O produto dos dois valores singulares é |det J| = sen b, e a soma dos quadrados é a dos elementos de J. */
export function menorSingular(b) {
  const soma = colunas(b).flat().reduce((s, v) => s + v * v, 0), det = Math.sin(b);
  return det / Math.sqrt((soma + Math.sqrt(soma ** 2 - 4 * det ** 2)) / 2);
}

export default function (p) {
  const { COR } = p;
  p.piso(8, 16);
  const braco = braco2R(p, COR.apagado, 1, 1), z = 0.1;
  const elipse = p.linha([], COR.amarelo, 4);
  const setas = [COR.turquesa, COR.azul, COR.claro, COR.laranja].map((cor, i) => p.seta([0, 0, 0], [0, 0, 1], cor, i < 2 ? 0.025 : 0.03));
  const nomes = [['só ombro', COR.turquesa], ['só cotovelo', COR.azul], ['pedido', COR.claro], ['entregue', COR.laranja]].map(([t, cor]) => p.rotulo(t, [0, 0, 0], cor));
  let amortecer = false;

  const dobra = p.faixa('Dobra do cotovelo b', { min: 0.01, max: 3.13, passo: 0.01, valor: 1, unidade: 'rad', aoMudar: atualizar });
  p.botao('Ligar o amortecimento', (botao) => { amortecer = !amortecer; botao.textContent = amortecer ? 'Desligar o amortecimento' : 'Ligar o amortecimento'; atualizar(); }, { destaque: true });
  const sigma = p.leitura('Pior direção (σ mín)'), juntas = p.leitura('Taxas das juntas'), entrega = p.leitura('A ponta entrega');

  function atualizar() {
    const b = dobra.valor, [c1, c2] = colunas(b), ponta = [2 * Math.cos(b / 2), 0];
    const para = ([vx, vy], alto = z) => [ponta[0] + ESCALA * vx, ponta[1] + ESCALA * vy, alto];
    const q = taxas(b, [1, 0], amortecer ? LAMBDA : 0);
    const feita = [c1[0] * q[0] + c2[0] * q[1], c1[1] * q[0] + c2[1] * q[1]];
    braco.postura(-b / 2, b);
    elipse.pontos(Array.from({ length: 97 }, (_, i) => { const t = (i * Math.PI) / 48; return para([c1[0] * Math.cos(t) + c2[0] * Math.sin(t), c1[1] * Math.cos(t) + c2[1] * Math.sin(t)]); }));
    [c1, c2, [1, 0], feita].forEach((v, i) => setas[i].mover(para([0, 0], z + 0.02 * i), para(v, z + 0.02 * i)));
    nomes[0].position.set(...para([0.75, c1[1] + 0.1])); nomes[1].position.set(...para([c2[0] - 0.9, c2[1] + 0.1])); nomes[2].position.set(...para([1.45, -0.3])); nomes[3].position.set(...para([feita[0] + 0.45, 0.3])); nomes[3].visible = feita[0] > 0.1;
    sigma(`${br(menorSingular(b), 3)} m/s`);
    juntas(`${br(Math.hypot(...q), 2)} rad/s`);
    entrega(`${br(feita[0], 2)} de 1 m/s`);
    p.desenhar();
  }
  atualizar();
}
