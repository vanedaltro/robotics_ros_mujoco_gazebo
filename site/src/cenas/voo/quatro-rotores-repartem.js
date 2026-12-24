import { br } from '../palco.js';
import { montarAviao } from './_comum.js';
import { DIREITA, FRENTE, PESO, TETO, comPrioridade, cortar, ideal, montarVtol, obter } from './_vtol.js';

export const descricao = 'O avião com uma coluna sobre cada rotor. A altura da coluna é a força daquele rotor, e a moldura clara é a força que a conta pediu. Coluna vermelha está no limite, em 0 ou em 8 newtons.';
export const dica = 'Peça 0,80 de guinada e veja a sustentação cair junto. Depois ligue a prioridade: a altura fica, e a guinada recebe só o que sobrou.';
export const opcoes = { camera: [-2.3, -2.1, 2.15], alvo: [0, 0, 0.52], proporcao: 1.25 };
export const estatica = true;

export default function (p) {
  const { COR } = p, K = 0.11, BASE = 0.14, aviao = montarAviao(p); montarVtol(p, aviao);
  const colunas = FRENTE.map((x, i) => {
    const y = -DIREITA[i], barra = p.caixote(0.12, 0.12, 1, COR.turquesa), h = 0.09, q = [[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]], teto = BASE + K * TETO;
    p.linha(q.map(([a, b]) => [x + a, y + b, teto]), COR.vermelho, 1.5);
    return { barra, x, y, pedido: p.linha([], COR.claro, 3), q, nome: p.rotulo('', [x, y, 0], COR.claro) };
  });
  const de = { aoMudar: mostrar };
  const tracao = p.faixa('Sustentação pedida', { min: 0, max: 32, passo: 0.01, valor: PESO, unidade: 'N', ...de });
  const mx = p.faixa('Rolagem', { min: -2, max: 2, passo: 0.02, valor: 0, unidade: 'N·m', ...de }), my = p.faixa('Arfagem', { min: -2, max: 2, passo: 0.02, valor: 0, unidade: 'N·m', ...de }), mz = p.faixa('Guinada', { min: -1, max: 1, passo: 0.02, valor: 0.3, unidade: 'N·m', ...de });
  let prioridade = false;
  const chave = p.botao('Ligar a prioridade', () => { prioridade = !prioridade; chave.textContent = prioridade ? 'Só cortar' : 'Ligar a prioridade'; mostrar(); }, { destaque: true });
  const lt = p.leitura('Sustentação obtida'), lg = p.leitura('Guinada obtida');
  function mostrar() {
    const m = [mx.valor, my.valor, mz.valor], pedido = ideal(tracao.valor, m), f = prioridade ? comPrioridade(tracao.valor, m) : cortar(pedido), [T, , , g] = obter(f);
    colunas.forEach(({ barra, x, y, pedido: moldura, q, nome }, i) => {
      const h = Math.max(0.004, K * f[i]), z = BASE + K * Math.max(-3, Math.min(12, pedido[i])); barra.scale.z = h; barra.position.set(x, y, BASE + h / 2);
      barra.material.color.setHex(f[i] > TETO - 0.01 || f[i] < 0.01 ? COR.vermelho : COR.turquesa); moldura.pontos(q.map(([a, b]) => [x + a, y + b, z]));
      nome.texto(`${br(f[i], 1)} N`); nome.position.set(x, y, Math.max(BASE + h, z) + 0.12);
    });
    lt(`${br(T, 2)} N`); lg(`${br(g, 2)} N·m`); p.desenhar();
  }
  mostrar();
}
