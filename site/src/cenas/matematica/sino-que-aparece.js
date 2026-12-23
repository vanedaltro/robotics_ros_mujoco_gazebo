import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { amostrar, barras } from './_comum.js';

export const descricao = 'Um histograma cresce com médias de medidas sorteadas. Com uma medida só, a forma é torta; juntando mais medidas em cada média, as barras se encaixam na curva em forma de sino.';
export const dica = 'Comece com 1 medida por média e vá subindo. O atraso, que é bem torto, demora mais para virar sino do que o dado. Olhe as duas pontas: elas são as últimas a se comportar.';
export const opcoes = { camera: [0.6, -6.2, 2.4], alvo: [0, 0, 0.8] };

const TOTAL = 20000, ALTURA = 2.5; // metros de desenho por unidade de densidade
/** Cada origem: como sortear, média, desvio e a distância entre valores vizinhos (0 = contínua). */
export const ORIGENS = {
  'atraso de mensagem': { sorteia: (s) => -10 * Math.log(1 - s.uniforme()), media: 10, desvio: 10, degrau: 0, unidade: ' ms' },
  dado: { sorteia: (s) => 1 + s.inteiro(6), media: 3.5, desvio: Math.sqrt(35 / 12), degrau: 1, unidade: '' },
  'caiu ou não, 30%': { sorteia: (s) => Number(s.uniforme() < 0.3), media: 0.3, desvio: Math.sqrt(0.21), degrau: 1, unidade: '' },
};
/** Média de n sorteios, em desvios-padrão a partir do centro. */
export function padronizada(o, n, s) { let soma = 0; for (let i = 0; i < n; i++) soma += o.sorteia(s); return (soma / n - o.media) / (o.desvio / Math.sqrt(n)); }

export default function (p) {
  const { COR } = p, X = (z) => z * 0.72, blocos = barras(p, 80);
  p.linha([[X(-4.4), -0.2, 0], [X(4.4), -0.2, 0]], COR.apagado, 1.5);
  for (const z of [-4, -2, 0, 2, 4]) p.rotulo(z ? br(z, 0) : 'média', [X(z), -0.3, -0.2], COR.apagado);
  p.rotulo('distância da média, em desvios', [0, -0.3, -0.62], COR.apagado);
  p.linha(amostrar(-4.4, 4.4, 90, (z) => [X(z), -0.2, (ALTURA * Math.exp((-z * z) / 2)) / Math.sqrt(2 * Math.PI)]), COR.laranja, 3.5); p.rotulo('o sino previsto', [X(2.1), -0.2, 0.85], COR.laranja);

  const nomes = Object.keys(ORIGENS); let qual = 0, s, contas, feitas, soma2, acima, abaixo;
  const n = p.faixa('Medidas em cada média', { min: 1, max: 60, passo: 1, valor: 1, aoMudar: () => p.recomecar() });
  const troca = p.botao(`Medida: ${nomes[0]}`, () => { qual = (qual + 1) % nomes.length; troca.textContent = `Medida: ${nomes[qual]}`; p.recomecar(); }, { destaque: true });
  const lm = p.leitura('Médias feitas'), ld = p.leitura('Desvio da média'), lc = p.leitura('Conta σ/√n'), lp = p.leitura('Abaixo de −2 · acima de 2');

  const largura = () => { const o = ORIGENS[nomes[qual]], d = o.degrau / (o.desvio * Math.sqrt(n.valor)); return d ? d * Math.ceil(0.2 / d) : 0.2; }; // faixas alinhadas aos valores possíveis
  const centro = () => { const o = ORIGENS[nomes[qual]]; return o.degrau ? -o.media * Math.sqrt(n.valor) / o.desvio : 0; };
  const sortear = (quantas) => {
    const o = ORIGENS[nomes[qual]], l = largura(), c = centro();
    for (let k = 0; k < quantas; k++) {
      const z = padronizada(o, n.valor, s), i = Math.floor((z - c) / l + (o.degrau ? 1e-6 : 0));
      contas.set(i, (contas.get(i) ?? 0) + 1); soma2 += z * z; acima += z > 2; abaixo += z < -2; feitas++;
    }
    const meia = o.degrau ? (l - o.degrau / (o.desvio * Math.sqrt(n.valor))) / 2 : l / 2; // centro do grupo de valores
    blocos.mostrar([...contas].map(([i, q]) => [X(c + i * l + meia), (ALTURA * q) / (feitas * l), COR.turquesa]).filter(([x]) => Math.abs(x) < X(4.6)), X(l) * 0.9);
    lm(br(feitas, 0)); ld(`${br((Math.sqrt(soma2 / feitas) * o.desvio) / Math.sqrt(n.valor), 2)}${o.unidade}`); lc(`${br(o.desvio / Math.sqrt(n.valor), 2)}${o.unidade}`);
    lp(`${br((100 * abaixo) / feitas, 1)}% · ${br((100 * acima) / feitas, 1)}%`);
  };
  p.inicio(() => { s = sorteador(1); contas = new Map(); feitas = soma2 = acima = abaixo = 0; sortear(50); });
  p.quadro((_, dt) => { if (dt > 0 && feitas < TOTAL) sortear(Math.min(80, TOTAL - feitas)); });
}
