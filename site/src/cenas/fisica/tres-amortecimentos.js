import { br, rk4 } from '../palco.js';
import { grafico, mola } from './_comum.js';

export const descricao = 'Duas massas de 2 kg sobre molas iguais são soltas de 1 metro acima do equilíbrio. Uma tem amortecimento crítico e a outra, o que você escolher.';
export const dica = 'Leve b de 2 a 8 e depois a 20. Pouco amortecimento balança; demais, volta com preguiça. O crítico (turquesa) chega antes sem passar do ponto.';
export const opcoes = { camera: [0, -7.4, 2.7], alvo: [0, 0, 1.45] };

const M = 2, K = 8, CRITICO = 8, REPOUSO = 1.4, FIM = 6; // kg, N/m, N·s/m, m de mola em repouso, s

export default function (p) {
  const { COR } = p;
  p.piso(12, 24);
  const montar = (x, cor) => {
    const m = mola(p, COR.apagado, 0.2), massa = p.caixote(0.62, 0.5, 0.36, cor);
    const cilindro = p.malha(new p.THREE.CylinderGeometry(0.07, 0.07, 0.55, 20), COR.risco), haste = p.malha(new p.THREE.CylinderGeometry(0.03, 0.03, 1, 12), COR.claro);
    for (const c of [cilindro, haste]) c.rotation.x = Math.PI / 2;
    m.position.x = massa.position.x = x; cilindro.position.set(x, 0, 0.275); haste.position.x = x;
    return (q) => { // a massa pousa na ponta da mola
      const z = REPOUSO + q;
      m.scale.z = z; massa.position.z = z + 0.18; haste.scale.y = z - 0.2; haste.position.z = (z + 0.2) / 2;
    };
  };
  const minha = montar(-2.75, COR.laranja), critica = montar(-1.7, COR.turquesa);
  // O gráfico usa a mesma altura das massas: a curva é o caminho do centro de cada uma.
  const em = grafico(p, { canto: [-0.95, 0, REPOUSO + 0.18 - 1.05], largura: 3.9, altura: 2.1, xs: [0, FIM], ys: [-1.05, 1.05], nomes: ['6 s', '1 m'] });
  const curvas = [p.linha([], COR.turquesa, 3), p.linha([], COR.laranja, 4)];
  const pontas = [p.bola(0.07, COR.turquesa), p.bola(0.07, COR.laranja)];

  const b = p.faixa('Amortecimento b', { min: 0, max: 20, passo: 0.5, valor: 2, unidade: 'N·s/m', aoMudar: () => p.recomecar() });
  const lerZ = p.leitura('ζ'), lerR = p.leitura('Raízes (1/s)'), lerN = p.leitura('Personalidade');

  let n, xs, trilhas;
  p.inicio(() => { n = 0; xs = [[1, 0], [1, 0]]; trilhas = [[], []]; });
  p.fisica(0.002, (h) => {
    if (n * h >= FIM) return;
    if (n % 10 === 0) xs.forEach((x, i) => trilhas[i].push(em(n * h, x[0])));
    xs = xs.map((x, i) => rk4(([q, v]) => [v, -(K * q + (i ? b.valor : CRITICO) * v) / M], x, h));
    n++;
  });
  p.quadro(() => {
    critica(xs[0][0]); minha(xs[1][0]);
    xs.forEach((x, i) => { curvas[i].pontos(trilhas[i]); pontas[i].position.set(...em(n * 0.002, x[0])); });
    const zeta = b.valor / (2 * Math.sqrt(K * M)), real = -b.valor / (2 * M), dentro = real ** 2 - K / M, raiz = Math.sqrt(Math.abs(dentro));
    lerZ(br(zeta, 2));
    lerR(dentro < 0 ? `${br(real, 2)} ± ${br(raiz, 2)}j` : dentro ? `${br(real - raiz, 2)} e ${br(real + raiz, 2)}` : `${br(real, 2)} dupla`);
    lerN(!zeta ? 'balança para sempre' : zeta < 1 ? 'subamortecido' : zeta > 1 ? 'superamortecido' : 'crítico');
  });
}
