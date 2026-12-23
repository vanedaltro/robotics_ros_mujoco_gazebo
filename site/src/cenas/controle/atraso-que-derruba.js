import { br } from '../palco.js';
import { grafico, repetir } from './_comum.js';

export const descricao = 'Uma haste que cai sozinha é segurada por um computador que lê e corrige em passos. Com atraso demais, a correção chega tarde e a haste cai.';
export const dica = 'Câmera lenta, dez vezes. Com duas amostras de atraso quase nenhum ganho segura; com três, nenhum. Um período menor devolve a folga.';
export const opcoes = { proporcao: 1.35, plano: true, altura: 2.5, alvo: [0.75, 0, 0.55] };

const LAMBDA = 18.7, T = 0.8, QUEDA = 30;

/** A planta de um passo: x ← c·x + d·u, com u parado durante h segundos. */
const planta = (h) => { const c = Math.exp(LAMBDA * h); return [c, (c - 1) / LAMBDA]; };

/** Maior |polo| da malha: raízes de z^(n+1) − c·z^n + d·K, todas ao mesmo tempo pelo método de Durand–Kerner. */
export function maiorModulo(K, atraso, h) {
  const [c, d] = planta(h), grau = atraso + 1;
  if (!atraso) return Math.abs(c - d * K);
  const vezes = ([a, b], [e, f]) => [a * e - b * f, a * f + b * e], modulo = ([a, b]) => Math.hypot(a, b);
  const polinomio = (z) => { let zn = [1, 0]; for (let i = 0; i < atraso; i++) zn = vezes(zn, z); const [a, b] = vezes(zn, [z[0] - c, z[1]]); return [a + d * K, b]; };
  const raizes = Array.from({ length: grau }, (_, i) => [Math.cos(0.4 + (2 * Math.PI * i) / grau), Math.sin(0.4 + (2 * Math.PI * i) / grau)]);
  for (let volta = 0; volta < 300; volta++) raizes.forEach((z, i) => {
    const div = raizes.reduce((s, w, j) => (i === j ? s : vezes(s, [z[0] - w[0], z[1] - w[1]])), [1, 0]), n = modulo(div) ** 2;
    const [a, b] = vezes(polinomio(z), [div[0] / n, -div[1] / n]);
    raizes[i] = [z[0] - a, z[1] - b];
  });
  return Math.max(...raizes.map(modulo));
}

/** Inclinação em graus, com 8 pontos dentro de cada período. */
export function simular(K, atraso, h) {
  const lista = [[0, 3]], fila = Array(atraso).fill(0);
  let x = 3;
  for (let k = 0; k * h < T; k++) {
    fila.push(-K * x);
    const u = fila.shift(), x0 = x;
    for (let j = 1; j <= 8; j++) {
      const [c, d] = planta((j * h) / 8);
      x = c * x0 + d * u;
      lista.push([(k + j / 8) * h, x]);
      if (Math.abs(x) >= QUEDA) return lista;
    }
  }
  return lista;
}

export default function (p) {
  const { COR, THREE } = p;
  const haste = p.adicionar(new THREE.Group()), barra = p.caixote(0.05, 0.05, 0.95, COR.turquesa), massa = p.bola(0.1, COR.turquesa);
  barra.position.z = 0.475; massa.position.z = 0.95; haste.add(barra, massa);
  haste.position.set(-0.45, 0, 0);
  p.linha([[-1.2, 0, 0], [0.25, 0, 0]], COR.apagado, 2);
  p.linha([[-0.45, 0.2, 0], [-0.45, 0.2, 1.25]], COR.apagado, 1.5, { tracejada: true });
  const g = grafico(p, { em: [0.65, 0, 0], largura: 1.65, altura: 1.25, t: [0, T], v: [-QUEDA, QUEDA] });
  g.nivel(0, COR.apagado);
  const curva = g.curva(COR.turquesa, 3), ponto = g.marca(COR.claro, 0.035);
  p.rotulo('inclinação', [0.95, 0, 1.38]); p.rotulo('30°', [0.53, 0, 1.25]); p.rotulo('−30°', [0.5, 0, 0]); p.rotulo('0,8 s', [2.2, 0, -0.13]);

  const refazer = { aoMudar: () => p.recomecar() };
  const K = p.faixa('Ganho K', { min: 10, max: 120, passo: 0.5, valor: 30, unidade: '1/s', ...refazer });
  const atraso = p.faixa('Atraso', { min: 0, max: 4, passo: 1, valor: 1, unidade: 'amostra(s)', ...refazer });
  const h = p.faixa('Período', { min: 5, max: 40, passo: 1, valor: 20, unidade: 'ms', ...refazer });
  const modulo = p.leitura('Maior módulo'), total = p.leitura('Atraso total'), fim = p.leitura('Resultado');
  let dados;
  p.inicio(() => {
    const passo = h.valor / 1000, m = maiorModulo(K.valor, atraso.valor, passo);
    dados = simular(K.valor, atraso.valor, passo);
    curva.dados(dados);
    modulo(br(m, 3)); total(`${br(atraso.valor * h.valor, 0)} ms`); fim(m < 1 ? 'segura' : 'não segura');
    const cor = m < 1 ? COR.turquesa : COR.vermelho;
    [curva, barra, massa].forEach((o) => o.material.color.set(cor));
  });
  repetir(p, T, (t) => {
    const i = dados.findIndex(([ti]) => ti >= t), [ti, x] = i < 0 ? dados.at(-1) : dados[i];
    haste.rotation.y = (x * Math.PI) / 180;
    ponto.em(ti, x);
  }, { ritmo: 0.1 });
}
