import { br } from '../palco.js';
import { amostrar, rad } from './_comum.js';

export const descricao = 'A curva do seno e um polinômio que tenta imitá-la perto de zero. Um traço vermelho marca o erro no ângulo escolhido.';
export const dica = 'Com grau 1 é a reta sen θ ≈ θ. Cada termo novo estica o trecho em que a imitação cola na curva.';
export const opcoes = { plano: true, altura: 4.6, alvo: [0, 0, 0] };
export const estatica = true;

const TETO = 2.05;
const taylor = (x, grau) => { let soma = 0, termo = x; for (let n = 1; n <= grau; n += 2) { soma += termo; termo *= (-x * x) / ((n + 1) * (n + 2)); } return soma; };

export default function (p) {
  const { COR } = p;
  p.linha([[-3.6, 0, 0], [3.6, 0, 0]], COR.apagado, 1.5); p.linha([[0, 0, -2.1], [0, 0, 2.1]], COR.apagado, 1.5);
  for (const g of [-180, -90, 90, 180]) { p.linha([[rad(g), 0, -0.06], [rad(g), 0, 0.06]], COR.apagado, 1.5); p.rotulo(`${g}°`.replace('-', '−'), [rad(g) - (Math.abs(g) > 90 ? 0.25 * Math.sign(g) : 0), 0, g > 0 ? -0.25 : 0.25]); }
  p.rotulo('sen θ', [-2.2, 0, -1.1], COR.turquesa);
  p.linha(amostrar(-3.6, 3.6, 160, (x) => [x, 0, Math.sin(x)]), COR.turquesa, 4);
  const imitacao = p.linha([], COR.laranja, 3), nome = p.rotulo('polinômio', [0, 0, 0], COR.laranja);
  const falta = p.linha([], COR.vermelho, 5), guia = p.linha([], COR.apagado, 1.5, { tracejada: true });
  const certo = p.bola(0.06, COR.turquesa), errado = p.bola(0.06, COR.laranja);

  const angulo = p.faixa('Ângulo θ', { min: 5, max: 175, passo: 5, valor: 45, unidade: '°', aoMudar: atualizar });
  const grau = p.faixa('Grau do polinômio', { min: 1, max: 9, passo: 2, valor: 1, casas: 0, aoMudar: atualizar });
  const seno = p.leitura('sen θ'), poli = p.leitura('Polinômio'), erro = p.leitura('Erro relativo');

  function atualizar() {
    const x = rad(angulo.valor), s = Math.sin(x), q = taylor(x, grau.valor);
    const visiveis = amostrar(-3.6, 3.6, 400, (v) => [v, -0.5, taylor(v, grau.valor)]).filter(([, , z]) => Math.abs(z) <= TETO);
    imitacao.pontos(visiveis);
    const [xf, , zf] = visiveis.at(-1); nome.position.set(...(Math.abs(zf) < 1.5 ? [2.3, 0, 1.15] : [Math.min(xf, 3) - 0.6, 0, zf * 0.92]));
    const topo = Math.max(-TETO, Math.min(TETO, q));
    falta.pontos([[x, -1, s], [x, -1, topo]]); guia.pontos([[x, 0, 0], [x, 0, s]]);
    certo.position.set(x, -2, s); errado.position.set(x, -2, q); errado.visible = q === topo;
    seno(br(s, 5)); poli(br(q, 5)); erro(`${br((100 * (q - s)) / s, 3)}%`);
    p.desenhar();
  }
  atualizar();
}
