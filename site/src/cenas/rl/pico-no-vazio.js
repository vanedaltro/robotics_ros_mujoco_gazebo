import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { Rede } from './_rede.js';

export const descricao = 'O valor de cada comando em um único estado. A curva cinza é a verdade, os pontos são o que o caderno gravou e a linha laranja é uma rede treinada só com eles. Fora dos pontos a rede inventa, e o comando que parece melhor fica justamente lá.';
export const dica = 'Sem coleira, a bolinha vermelha corre para onde ninguém testou. Aperte a coleira até ela voltar para perto dos pontos. Depois leve o caderno para cima do pico.';
export const opcoes = { plano: true, altura: 3.7, alvo: [0, 0, -0.05], proporcao: 1.4 };

const verdade = (a) => (a < 0.3 ? 1 - 1.1 * (a - 0.3) ** 2 : 1 - 5 * (a - 0.3) ** 2), LARGURA = 0.6, QTD = 40;
/** O comando que maximiza valor − coleira·(distância até o meio do caderno)². */
export function escolher(q, meio, coleira) { let m = [-1, -Infinity]; for (let k = 0; k <= 200; k++) { const a = k / 100 - 1, n = q(a) - coleira * (a - meio) ** 2; if (n > m[1]) m = [a, n]; } return m[0]; }
export default function (p) {
  const { COR, THREE } = p, P = (a, v, y = 0) => [2.2 * a, y, Math.max(-1.55, Math.min(1.75, 1.15 * v - 0.25))], eixo = Array.from({ length: 101 }, (_, k) => k / 50 - 1), zona = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(2.2 * LARGURA, 3.3), new THREE.MeshBasicMaterial({ color: 0x182b30, side: 2 }))); zona.rotation.x = Math.PI / 2;
  p.linha([[-2.2, 0, -1.6], [2.2, 0, -1.6]], COR.apagado, 2); p.rotulo('comando do motor', [0, 0, -1.76], COR.claro); p.linha(eixo.map((a) => P(a, verdade(a), 0.05)), COR.apagado, 3); const linha = p.linha([], COR.laranja, 4), pontos = Array.from({ length: QTD }, () => p.bola(0.035, COR.claro)), quer = p.bola(0.085, COR.vermelho), real = p.bola(0.085, COR.turquesa), queda = p.linha([], COR.vermelho, 2, { tracejada: true });
  let s = 1, rede, dados, k; const fm = p.faixa('Meio do caderno', { min: -0.6, max: 0.6, passo: 0.1, valor: -0.4, casas: 1, aoMudar: () => p.recomecar() }), fc = p.faixa('Coleira', { min: 0, max: 5, passo: 0.25, valor: 0, casas: 2, aoMudar: () => mostrar() }); p.botao('Outra rede', () => { s++; p.recomecar(); }); const lp = p.leitura('A rede promete'), lv = p.leitura('Vale de verdade');
  p.inicio(() => { const g = sorteador(s); rede = new Rede([1, 32, 32, 1], g, { passo: 3e-3 }); dados = pontos.map((b) => { const a = fm.valor + g.uniforme(-LARGURA / 2, LARGURA / 2), v = verdade(a) + 0.04 * g.normal(); b.position.set(...P(a, v, -0.1)); return [a, v]; }); zona.position.set(2.2 * fm.valor, 0.2, 0.08); k = 0; treinar(300); mostrar(); });
  function treinar(n) { for (; n-- > 0 && k < 1500; k++) { for (const [a, v] of dados) rede.tras([(rede.frente([a])[0] - v) / QTD]); rede.aprender(); } }
  function mostrar() { const q = (a) => rede.frente([a])[0], a = escolher(q, fm.valor, fc.valor), v = q(a); linha.pontos(eixo.map((x) => P(x, q(x)))); quer.position.set(...P(a, v, -0.2)); real.position.set(...P(a, verdade(a), -0.2)); queda.pontos([P(a, v, -0.15), P(a, verdade(a), -0.15)]); lp(br(v, 2)); lv(br(verdade(a), 2)); p.desenhar(); }
  p.quadro((_, dt) => { if (dt <= 0 || k >= 1500) return; treinar(12); mostrar(); });
}
