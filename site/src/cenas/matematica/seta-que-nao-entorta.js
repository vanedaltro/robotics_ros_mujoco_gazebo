import { br } from '../palco.js';
import { amostrar, graus, rad } from './_comum.js';

export const descricao = 'Um plano com duas setas que saem do centro: a que entra na matriz, de tamanho 1, e a que sai. Quando as duas ficam na mesma linha, a linha acende: é um autovetor.';
export const dica = 'Gire devagar até a linha acender. A matriz M tem duas direções dessas, em 45° e 135°. A que gira 90° não tem nenhuma.';
export const opcoes = { plano: true, altura: 6.8, alvo: [0, 0, 0], proporcao: 1 };
export const estatica = true;

export const MATRIZES = [['M (o exemplo da tabela)', [2, 1, 1, 2]], ['A (a dos números negativos)', [-1, 2, 0, -3]], ['giro de 90°', [0, -1, 1, 0]]];
export const aplicar = ([a, b, c, d], [x, y]) => [a * x + b * y, c * x + d * y];
/** Ângulo, em radianos, entre a linha de v e a de Av: zero quando v é autovetor. */
export function desvio(m, v) { const s = aplicar(m, v); return Math.atan2(Math.abs(v[0] * s[1] - v[1] * s[0]), Math.abs(v[0] * s[0] + v[1] * s[1])); }

export default function (p) {
  const { COR } = p, ponto = ([x, y], z = 0) => [x, z, y];
  for (let k = -3; k <= 3; k++) { p.linha([[k, 0.1, -3.2], [k, 0.1, 3.2]], COR.risco, k ? 0.8 : 2); p.linha([[-3.2, 0.1, k], [3.2, 0.1, k]], COR.risco, k ? 0.8 : 2); }
  p.linha(amostrar(0, 2 * Math.PI, 72, (a) => ponto([Math.cos(a), Math.sin(a)], 0.05)), COR.apagado, 1.5);
  const elipse = p.linha([], COR.turquesa, 1.5), acesa = p.linha([], COR.amarelo, 5);
  const sai = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.06), entra = p.seta([0, -0.1, 0], [1, -0.1, 0], COR.laranja, 0.06);
  const nomeSai = p.rotulo('sai', [0, 0, 0], COR.turquesa), nomeEntra = p.rotulo('entra', [0, 0, 0], COR.laranja);

  let qual = 0;
  const giro = p.faixa('Direção da seta que entra', { min: 0, max: 360, passo: 1, valor: 20, unidade: '°', aoMudar: mostrar });
  const troca = p.botao(`Matriz: ${MATRIZES[0][0]}`, () => { qual = (qual + 1) % MATRIZES.length; troca.textContent = `Matriz: ${MATRIZES[qual][0]}`; mostrar(); }, { destaque: true });
  const le = p.leitura('Entra'), ls = p.leitura('Sai'), lv = p.leitura('Veredito');
  const par = ([x, y]) => `(${br(x, 2)}; ${br(y, 2)})`;
  function mostrar() {
    const m = MATRIZES[qual][1], a = rad(giro.valor), v = [Math.cos(a), Math.sin(a)], s = aplicar(m, v), torto = desvio(m, v), achou = torto < rad(0.6);
    entra.mover(ponto([0, 0], -0.1), ponto(v, -0.1)); sai.mover([0, 0, 0], ponto(s));
    elipse.pontos(amostrar(0, 2 * Math.PI, 72, (t) => ponto(aplicar(m, [Math.cos(t), Math.sin(t)]), 0.05)));
    acesa.pontos(achou ? [ponto([-3.3 * v[0], -3.3 * v[1]], 0.03), ponto([3.3 * v[0], 3.3 * v[1]], 0.03)] : []);
    // Rótulos para lados opostos da linha: não se cobrem quando as setas coincidem.
    const lado = [-v[1], v[0]], n = Math.hypot(...s) || 1, q = [-s[1] / n, s[0] / n];
    nomeEntra.position.set(0.7 * v[0] - 0.33 * lado[0], -0.2, 0.7 * v[1] - 0.33 * lado[1]); nomeSai.position.set(0.8 * s[0] + 0.33 * q[0], -0.2, 0.8 * s[1] + 0.33 * q[1]);
    le(par(v)); ls(par(s)); lv(achou ? `mesma linha, λ = ${br(v[0] * s[0] + v[1] * s[1], 0)}` : `entortou ${br(graus(torto), 0)}°`);
    p.desenhar();
  }
  mostrar();
}
