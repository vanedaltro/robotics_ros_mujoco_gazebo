import { br } from '../palco.js';
import { grafico } from './_comum.js';

export const descricao = 'À esquerda, os dois polos de uma antena no plano complexo. No meio, a antena vibrando. À direita, a vibração ao longo do tempo.';
export const dica = 'Antena com m = 1 kg. Mais para a esquerda, morre mais rápido; mais longe do eixo horizontal, vibra mais rápido. À direita da linha vertical, cresce.';
export const opcoes = { plano: true, altura: 4, alvo: [0, 0, 0] };

const FIM = 6;

export default function (p) {
  const { COR } = p;
  const s = grafico(p, { canto: [-3.05, 0, -1.6], largura: 2.8, altura: 3.2, xs: [-7, 2], ys: [-5, 5] });
  const [ex, , baixo] = s(0, -5), [direita, , alto] = s(2, 5);
  // A metade perigosa do plano: parte real positiva.
  const perigo = p.adicionar(new p.THREE.Mesh(new p.THREE.PlaneGeometry(direita - ex, alto - baixo), new p.THREE.MeshBasicMaterial({ color: COR.vermelho, transparent: true, opacity: 0.16, side: 2 })));
  perigo.rotation.x = Math.PI / 2; perigo.position.set((ex + direita) / 2, 2, 0);
  p.linha([s(0, -5), s(0, 5)], COR.claro, 2);
  p.rotulo('real', s(-6.2, 0.45)); p.rotulo('imaginário', s(-1.7, 4.7)); p.rotulo('cresce', s(1, -4.6), COR.vermelho);
  const polos = [0, 1].map(() => [p.linha([], COR.turquesa, 4), p.linha([], COR.turquesa, 4)]);
  const base = p.caixote(0.4, 0.1, 0.12, COR.risco); base.position.set(0.3, 0, -1.55);
  const antena = p.linha([], COR.laranja, 5), ponta = p.bola(0.07, COR.laranja);
  const em = grafico(p, { canto: [0.95, 0, -1.5], largura: 2.1, altura: 3, xs: [0, FIM], ys: [-2, 2], nomes: ['6 s', ''] });
  const curva = p.linha([], COR.turquesa, 3), agora = p.bola(0.07, COR.laranja);

  const refazer = { aoMudar: () => p.recomecar() };
  const b = p.faixa('Amortecimento b', { min: -0.5, max: 8, passo: 0.1, valor: 2, unidade: 'N·s/m', ...refazer });
  const k = p.faixa('Rigidez k', { min: 1, max: 20, passo: 0.5, valor: 5, unidade: 'N/m', ...refazer });
  const lerP = p.leitura('Polos'), lerC = p.leitura('O que acontece');

  let x, fim; // resposta de quem é solto de 1, parado, e até quando ela cabe no gráfico
  p.inicio(() => {
    const real = -b.valor / 2, dentro = real ** 2 - k.valor, raiz = Math.sqrt(Math.abs(dentro)), duplo = raiz < 1e-6;
    x = (t) => {
      const e = Math.exp(real * t);
      if (duplo) return e * (1 - real * t);
      return dentro < 0 ? e * (Math.cos(raiz * t) - (real / raiz) * Math.sin(raiz * t)) : e * (Math.cosh(raiz * t) - (real / raiz) * Math.sinh(raiz * t));
    };
    const lugares = dentro < 0 ? [[real, raiz], [real, -raiz]] : [[real - raiz, 0], [real + raiz, 0]];
    lugares.forEach(([re, im], i) => {
      const [cx, , cz] = s(re, im), d = 0.09;
      polos[i][0].pontos([[cx - d, -1, cz - d], [cx + d, -1, cz + d]]); polos[i][1].pontos([[cx - d, -1, cz + d], [cx + d, -1, cz - d]]);
      for (const l of polos[i]) l.material.color.set(real > 0 ? COR.vermelho : COR.turquesa);
    });
    const tempos = Array.from({ length: 241 }, (_, i) => (i * FIM) / 240), saida = tempos.findIndex((t) => Math.abs(x(t)) > 2);
    if (saida > 0) tempos.length = saida;
    fim = tempos.at(-1);
    curva.pontos(tempos.map((t) => em(t, x(t))));
    lerP(dentro < 0 ? `${br(real, 2)} ± ${br(raiz, 2)}j` : `${br(real - raiz, 2)} e ${br(real + raiz, 2)}`);
    lerC(real > 0 ? 'cresce sem parar' : !real ? 'vibra para sempre' : dentro < 0 ? 'vibra e morre' : 'volta sem vibrar');
  });
  p.quadro((t) => {
    const q = x(Math.min(t, fim));
    // A haste dobra como uma viga presa embaixo: o desvio cresce com o quadrado da altura.
    antena.pontos(Array.from({ length: 13 }, (_, i) => [0.3 + 0.26 * q * (i / 12) ** 2, 0, -1.5 + 2.6 * (i / 12)]));
    ponta.position.set(0.3 + 0.26 * q, 0, 1.1);
    agora.position.set(...em(Math.min(t, fim), q)); agora.position.y = -1;
  });
}
