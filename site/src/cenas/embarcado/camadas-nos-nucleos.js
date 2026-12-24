import { br } from '../palco.js';
import { etiqueta } from './_comum.js';
import { PLANTA } from './_rede-gente.js';

export const descricao = 'Linha do tempo de uma foto dentro do ESP32, com um bloco por camada. Blocos turquesa misturam canais com 1 por 1; blocos azuis olham 3 por 3. Com dois núcleos há duas faixas, e a foto termina quase na metade do tempo.';
export const dica = 'Ligue o segundo núcleo e depois a instrução especial. Os tempos são os que medi na placa, camada por camada. Veja quais blocos encolhem em cada caso.';
export const opcoes = { plano: true, altura: 4.3, alvo: [0, 0, 0], proporcao: 1.8 };
export const estatica = true;

// ms por camada, medidos com o contador de ciclos em um ESP32 a 240 MHz. O último número é a camada de saída.
const MEDIDO = {
  'comum-1': [37.9, 9.9, 23.4, 21.2, 59.3, 8.1, 42.3, 18.3, 78.9, 4.8, 38.0, 10.5, 67.3, 10.5, 67.3, 10.5, 67.3, 1.9],
  'comum-2': [19.3, 5.0, 12.3, 10.8, 31.6, 4.1, 22.7, 9.3, 42.6, 2.5, 20.6, 5.4, 36.5, 5.5, 36.4, 5.5, 36.6, 1.9],
  'mula-1': [38.1, 9.9, 14.2, 21.3, 33.7, 8.1, 23.6, 18.3, 42.7, 4.8, 21.4, 10.5, 37.3, 10.5, 37.3, 10.5, 37.3, 1.05],
  'mula-2': [19.4, 5.1, 7.7, 10.8, 19.1, 4.1, 13.6, 9.3, 25.1, 2.5, 12.6, 5.4, 22.2, 5.5, 22.1, 5.4, 22.2, 1.05],
};
const X = (ms) => -3.3 + (6.7 * ms) / 600, FAIXA = [0.75, -0.25];

export default function (p) {
  const { COR } = p;
  for (let t = 0; t <= 600; t += 100) { p.linha([[X(t), 0.5, -0.85], [X(t), 0.5, 1.35]], COR.risco, 1); p.rotulo(`${t}`, [X(t), 0, -1.02], COR.apagado); }
  p.rotulo('milissegundos', [X(300), 0, -1.36], COR.apagado);
  const nomes = FAIXA.map((z, i) => etiqueta(p, `núcleo ${i ? 0 : 1}`, [X(0), 0, z + 0.45], COR.claro));
  [['1 × 1, mistura canais', COR.turquesa, -2.9], ['3 × 3', COR.azul, 0.9]].forEach(([n, c, x]) => { p.caixote(0.16, 0.01, 0.16, c).position.set(x, 0, -1.75); etiqueta(p, n, [x + 0.16, 0, -1.75], c); });
  const blocos = FAIXA.map((z) => MEDIDO['mula-1'].map((_, i) => { const b = p.caixote(1, 0.01, 0.6, i < PLANTA.length && PLANTA[i][0] !== 'ponto' ? COR.azul : COR.turquesa); b.position.z = z; return b; }));
  const fim = p.linha([], COR.laranja, 3), nota = p.rotulo('', [0, 0, 1.55], COR.laranja);

  let dois = false, mula = false;
  const bd = p.botao('Ligar o segundo núcleo', () => { dois = !dois; bd.textContent = dois ? 'Desligar o segundo núcleo' : 'Ligar o segundo núcleo'; mostrar(); }, { destaque: true });
  const bm = p.botao('Usar a instrução especial', () => { mula = !mula; bm.textContent = mula ? 'Voltar ao C++ comum' : 'Usar a instrução especial'; mostrar(); });
  const lt = p.leitura('Uma foto'), lf = p.leitura('Dá para fazer'), lg = p.leitura('Contra o começo');
  const soma = (v) => v.reduce((a, b) => a + b, 0);

  function mostrar() {
    const ms = MEDIDO[`${mula ? 'mula' : 'comum'}-${dois ? 2 : 1}`], total = soma(ms);
    blocos.forEach((faixa, n) => { let t = 0; faixa.forEach((b, i) => { b.visible = n === 0 || (dois && i < PLANTA.length); b.scale.x = Math.max(0.004, X(ms[i]) - X(0) - 0.012); b.position.x = X(t + ms[i] / 2); t += ms[i]; }); });
    nomes[1].texto(dois ? 'núcleo 0' : 'núcleo 0, parado'); fim.pontos([[X(total), -0.1, -0.85], [X(total), -0.1, 1.35]]); nota.position.x = Math.min(X(total), 2.9); nota.texto(`${br(total, 0)} ms`);
    lt(`${br(total, 0)} ms`); lf(`${br(1000 / total, 1)} por segundo`); lg(`${br(soma(MEDIDO['comum-1']) / total, 1)}×`); p.desenhar();
  }
  mostrar();
}
