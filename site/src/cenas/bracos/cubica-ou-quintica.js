import { br, rk4 } from '../palco.js';
import { grafico } from './_comum.js';

export const descricao = 'Dois carrinhos percorrem 1 metro no mesmo tempo, um com relógio cúbico e outro com relógio quíntico. Cada um leva uma haste flexível, e a do cúbico chacoalha mais.';
export const dica = 'Laranja é o cúbico, que arranca com aceleração cheia. Turquesa é o quíntico. As hastes são molas de 2 Hz, com o balanço desenhado 3 vezes maior. Encurte o T e veja qual treme.';
export const opcoes = { proporcao: 1.45, camera: [0.5, -2.45, 0.95], alvo: [0.5, 0, 0.5] };

const LIMITES = [1, 2, 6], PICOS = [1.875, 5.7735, 60], UNIDADES = ['m/s', 'm/s²', 'm/s³'], NOMES = ['velocidade', 'aceleração', 'jerk'];
const EXAGERO = 3; // o balanço de verdade é de milímetros
const DEPOIS = 1.5; // s que a haste ainda balança com o carrinho parado

/** [s, s', s'', s'''] em função de u = t/T, para 1 m de percurso. */
export const relogios = {
  cubico: (u) => [3 * u ** 2 - 2 * u ** 3, 6 * u - 6 * u ** 2, 6 - 12 * u, -12],
  quintico: (u) => [10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5, 30 * u ** 2 - 60 * u ** 3 + 30 * u ** 4, 60 * u - 180 * u ** 2 + 120 * u ** 3, 60 - 360 * u + 360 * u ** 2],
};
export const picos = (T) => PICOS.map((k, i) => k / T ** (i + 1));

/** Balanço da haste, em metros, a cada 5 ms: uma mola de 2 Hz sacudida pela aceleração do carrinho. */
export function balanco(relogio, T) {
  const w = 4 * Math.PI, lista = [], h = 0.005;
  let x = [0, 0];
  for (let i = 0; i <= (T + DEPOIS) / h; i++) {
    lista.push(x[0]);
    const a = i * h < T ? relogio((i * h) / T)[2] / T ** 2 : 0;
    x = rk4(([d, v]) => [v, -w * w * d - 0.04 * w * v - a], x, h);
  }
  return lista;
}

export default function (p) {
  const { COR } = p;
  p.piso(5, 25);
  const carros = [['cubico', COR.laranja, 0.16], ['quintico', COR.turquesa, -0.2]].map(([nome, cor, y]) => {
    p.linha([[0, y, 0.01], [1, y, 0.01]], COR.apagado, 3);
    return { relogio: relogios[nome], cor, y, base: p.caixote(0.14, 0.12, 0.07, cor), haste: p.linha([], cor, 4), bola: p.bola(0.032, cor) };
  });
  const g = grafico(p, { em: [0, 0.8, 0.45], largura: 1, altura: 0.62, t: [0, 1], v: [-1, 1] });
  const curvas = carros.map((c) => g.curva(c.cor, 3)), marcas = carros.map((c) => g.marca(c.cor, 0.018));
  const zero = g.nivel(0, COR.apagado), tetos = [g.nivel(1, COR.amarelo, 'limite'), g.nivel(-1, COR.amarelo)];
  const titulo = p.rotulo('', [0.18, 0.8, 1.14]);

  let ordem = 1;
  const T = p.faixa('Duração T', { min: 1, max: 4, passo: 0.01, valor: 2.16, unidade: 's', aoMudar: () => p.recomecar() });
  p.botao('Ver o jerk', (b) => { ordem = (ordem + 1) % 3; b.textContent = `Ver ${['a aceleração', 'o jerk', 'a velocidade'][ordem]}`; p.recomecar(); }, { destaque: true });
  const leituras = ['Pico de velocidade', 'Pico de aceleração', 'Pico de jerk'].map((n) => p.leitura(`${n} (quíntico)`));

  p.inicio(() => {
    const k = ordem + 1, pico = picos(T.valor), alto = 1.2 * Math.max(LIMITES[ordem], pico[ordem]);
    g.v = [ordem ? -alto : 0, alto];
    carros.forEach((c, i) => {
      c.balanco = balanco(c.relogio, T.valor);
      const pares = Array.from({ length: 81 }, (_, j) => [j / 80, c.relogio(j / 80)[k] / T.valor ** k]);
      // Nas pontas a aceleração do cúbico salta, e o jerk é infinito: a curva sai pelo teto do gráfico.
      if (c.relogio === relogios.cubico && ordem) { const salto = ordem === 1 ? 0 : 1e9; pares.unshift([0, salto]); pares.push([1, salto]); }
      curvas[i].dados(pares);
    });
    zero.em(0); tetos[0].em(LIMITES[ordem]); tetos[1].em(-LIMITES[ordem]); tetos[1].visible = ordem > 0;
    titulo.texto(`${NOMES[ordem]} (${UNIDADES[ordem]})`);
    leituras.forEach((l, i) => l(`${br(pico[i], 2)} de ${LIMITES[i]} ${UNIDADES[i]}`));
  });
  // O fim depende de T; a repetição lê o valor atual a cada quadro.
  let t = 0;
  p.inicio(() => { t = 0; });
  p.quadro((_, dt) => {
    t = t + dt > T.valor + DEPOIS ? 0 : Math.max(0, t + dt);
    const u = Math.min(1, t / T.valor);
    carros.forEach((c, i) => {
      const s = c.relogio(u), d = EXAGERO * (c.balanco[Math.floor(t / 0.005)] ?? 0);
      c.base.position.set(s[0], c.y, 0.05);
      c.haste.pontos([0, 0.25, 0.5, 0.75, 1].map((f) => [s[0] + d * f ** 2, c.y, 0.08 + 0.26 * f]));
      c.bola.position.set(s[0] + d, c.y, 0.34);
      marcas[i].em(u, s[ordem + 1] / T.valor ** (ordem + 1));
    });
  });
}
