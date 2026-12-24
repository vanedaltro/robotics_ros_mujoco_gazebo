import { br } from '../palco.js';

export const descricao = 'Um retângulo de 4 por 3 metros cresce nos dois lados. O ganho de área são duas faixas e um cantinho. As barras ao lado mostram o peso de cada parte no ritmo de crescimento.';
export const dica = 'Diminua o tempo: as faixas encolhem no mesmo passo que ele, e o cantinho encolhe muito mais. No ritmo (barras), as duas faixas ficam e o cantinho some. Sobra a regra do produto.';
export const opcoes = { plano: true, altura: 6.2, alvo: [0.05, 0, 0] };
export const estatica = true;

const E = 1.15, X0 = -4, Z0 = -2.1; // unidades de cena por metro

export default function (p) {
  const { COR } = p;
  const bloco = (cor) => { const m = p.caixote(1, 0.1, 1, cor); return (x, z, l, a) => { m.visible = l > 1e-4 && a > 1e-4; m.scale.set(Math.max(l, 1e-4), 1, Math.max(a, 1e-4)); m.position.set(x + l / 2, 0, z + a / 2); }; };
  const base = bloco(COR.risco), lado = bloco(COR.turquesa), topo = bloco(COR.azul), canto = bloco(COR.laranja);
  base(X0, Z0, 4 * E, 3 * E); p.rotulo('4 m', [X0 + 2 * E, 0, Z0 - 0.22]); p.rotulo('3 m', [X0 - 0.32, 0, Z0 + 1.5 * E]);
  const nL = p.rotulo('g·Δf', [0, 0, 0], COR.turquesa), nT = p.rotulo('f·Δg', [0, 0, 0], COR.azul);
  const bL = bloco(COR.turquesa), bT = bloco(COR.azul), bC = bloco(COR.laranja);
  p.linha([[2.6, 0, Z0], [4.6, 0, Z0]], COR.apagado, 2); p.rotulo('ganho ÷ tempo', [3.6, 0, Z0 - 0.22]);
  const H = 3.4; // unidades por m²/s
  bL(3.1, Z0, 1, 0.3 * H); bT(3.1, Z0 + 0.3 * H, 1, 0.8 * H);
  p.rotulo('0,3', [2.8, 0, Z0 + 0.15 * H], COR.turquesa); p.rotulo('0,8', [2.8, 0, Z0 + 0.7 * H], COR.azul); const nC = p.rotulo('', [0, 0, 0], COR.laranja); nC.center.x = 0.6;

  const t = p.faixa('Tempo Δt', { min: 0.01, max: 3, passo: 0.01, valor: 3, unidade: 's', aoMudar: atualizar });
  p.botao('Dividir por 10', () => { t.definir(t.valor / 10 < 0.01 ? 3 : t.valor / 10); atualizar(); });
  const lerR = p.leitura('Ganho ÷ tempo'), lerC = p.leitura('Parte do cantinho');

  function atualizar() {
    const d = t.valor, df = 0.1 * d, dg = 0.2 * d, x = X0 + 4 * E, z = Z0 + 3 * E;
    lado(x, Z0, df * E, 3 * E); topo(X0, z, 4 * E, dg * E); canto(x, z, df * E, dg * E);
    nL.position.set(x + df * E + 0.4, 0, Z0 + 1.5 * E); nT.position.set(X0 + 2 * E, 0, z + dg * E + 0.2);
    bC(3.1, Z0 + 1.1 * H, 1, 0.02 * d * H); nC.position.set(3.6, 0, Z0 + 1.1 * H + 0.02 * d * H + 0.22); nC.texto(`cantinho: ${br(0.02 * d, 4)}`);
    lerR(`${br(1.1 + 0.02 * d, 4)} m²/s`); lerC(`${br((100 * 0.02 * d) / (1.1 + 0.02 * d), 2)}%`);
    p.desenhar();
  }
  atualizar();
}
