import { br } from '../palco.js';
import { grafico } from '../controle/_comum.js';

export const descricao = 'Gráfico da força medida, ciclo a ciclo, de um robô que encosta e corrige a posição conforme a força que falta. Dependendo do ganho, da dureza e do atraso, a força assenta em 5 newtons ou quica.';
export const dica = 'Ache um ganho que assenta na esponja e passe para o aço sem mexer nele. O que decide é o produto dos dois, comparado com o limite, que cai com o atraso.';
export const opcoes = { plano: true, altura: 2.7, alvo: [0.05, 0, 0], proporcao: 1.55 };
export const estatica = true;

const COISAS = [['esponja', 5e3], ['borracha', 1.5e4], ['aço', 2e5]], N = 60;
export const encostar = (ganho, dureza, atraso, ciclos = N, quero = 5) => { let x = 0; const f = Array(atraso + 1).fill(0); for (let k = 0; k < ciclos; k++) { x += ganho * (quero - f[f.length - 1 - atraso]); f.push(Math.max(0, dureza * x)); } return f.slice(atraso + 1); };
export const limite = (atraso) => 2 * Math.sin(Math.PI / (2 * (2 * atraso + 1)));
export default function (p) {
  const { COR } = p, g = grafico(p, { em: [-1.75, 0, -1], largura: 3.4, altura: 2.05, t: [0, N], v: [0, 20] }), curva = g.curva(COR.turquesa, 3), pedido = g.curva(COR.amarelo, 2, { tracejada: true }); pedido.dados([[0, 5], [N, 5]]);
  p.rotulo('ciclos', [1.5, 0, -1.15], COR.apagado); const teto = p.rotulo('', [-1.5, 0, 1.17], COR.apagado), rp = p.rotulo('pedido: 5 N', [1.35, 0, 0], COR.amarelo); let qual = 0;
  const b = p.botao('Toca em: esponja', () => { qual = (qual + 1) % 3; b.textContent = `Toca em: ${COISAS[qual][0]}`; mostrar(); }, { destaque: true }), ganho = p.faixa('Ganho', { min: 0.002, max: 0.2, passo: 0.002, valor: 0.1, casas: 3, unidade: ' mm/N', aoMudar: mostrar }), atraso = p.faixa('Atraso do sensor', { min: 0, max: 3, passo: 1, valor: 1, unidade: ' ciclos', aoMudar: mostrar });
  const lp = p.leitura('Ganho × dureza'), ll = p.leitura('Limite'), lr = p.leitura('Resultado');
  function mostrar() { const gk = (ganho.valor / 1000) * COISAS[qual][1], f = encostar(ganho.valor / 1000, COISAS[qual][1], atraso.valor), alto = Math.max(20, ...f), L = limite(atraso.valor), bom = gk < L; g.v = [0, alto]; pedido.dados([[0, 5], [N, 5]]); rp.position.set(1.35, 0, g.ponto(0, 5)[2] + 0.12); teto.texto(`${br(alto, 0)} N`); curva.material.color.setHex(bom ? COR.turquesa : COR.vermelho); curva.dados(f.map((v, k) => [k, v])); lp(br(gk, 2)); ll(br(L, 2)); lr(bom ? 'assenta' : 'quica'); p.desenhar(); }
  mostrar();
}
