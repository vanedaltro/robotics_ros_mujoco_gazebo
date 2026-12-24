import { br, limitar } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'Um gráfico com a chance de sucesso do aluno em cada nível de dificuldade. Uma bolinha marca o nível atual: sobe um pouco a cada acerto e desce mais a cada tombo, até ficar rondando o ponto de empate.';
export const dica = 'Deixe a bolinha assentar. Depois faça o tombo custar menos: ela vai morar em um nível mais difícil, com mais quedas.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0], proporcao: 1.45 };

const NIVEIS = [0.3, 1.6];
/** O aluno de mentira do capítulo 8.15: aguenta até perto do nível 1,2. */
export const chance = (nivel) => 1 / (1 + Math.exp(12 * (nivel - 1.2)));

export default function (p) {
  const { COR } = p, em = grafico(p, { canto: [-1.75, 0, -1.05], largura: 3.6, altura: 2.1, xs: NIVEIS, ys: [0, 1], titulo: 0, nomes: ['', 'chance de dar certo'] });
  p.rotulo('nível de dificuldade', em(1.6, 0)).center.set(1, -0.5);
  p.linha(Array.from({ length: 81 }, (_, i) => NIVEIS[0] + (i / 80) * (NIVEIS[1] - NIVEIS[0])).map((n) => em(n, chance(n))), COR.apagado, 3);
  const empate = p.linha([], COR.laranja, 2, { tracejada: true }), nEmpate = p.rotulo('', [0, 0, 0], COR.laranja); nEmpate.center.set(0, 1.3);
  const visitas = Array.from({ length: 52 }, () => p.linha([], COR.turquesa, 4)), bola = p.bola(0.075, COR.turquesa); bola.position.y = -0.2;
  const sobe = p.faixa('Acerto sobe', { min: 0.01, max: 0.1, passo: 0.01, valor: 0.03 }), desce = p.faixa('Tombo desce', { min: 0.02, max: 0.2, passo: 0.01, valor: 0.1 });
  const lc = p.leitura('Conta do empate'), ls = p.leitura('Acertos medidos'), ln = p.leitura('Nível médio');
  let nivel, ultimos, conta, s, antes = '';
  const zerar = () => { ultimos = []; conta = new Array(52).fill(0); };
  p.inicio(() => { nivel = 0.3; s = sorteador(3); bola.material.color.set(COR.turquesa); zerar(); });
  p.fisica(1 / 60, () => {
    const agora = `${sobe.valor}/${desce.valor}`; if (agora !== antes) { antes = agora; zerar(); }
    const certo = s.uniforme() < chance(nivel); nivel = limitar(nivel + (certo ? sobe.valor : -desce.valor), ...NIVEIS); bola.material.color.set(certo ? COR.turquesa : COR.vermelho);
    ultimos.push([nivel, certo]); if (ultimos.length > 1500) ultimos.shift();
    conta[Math.min(51, Math.floor(((nivel - 0.3) / 1.3) * 52))]++;
  });
  p.quadro(() => {
    const e = desce.valor / (sobe.valor + desce.valor); empate.pontos([em(0.3, e), em(1.6, e)]); nEmpate.texto(`empate: ${br(100 * e, 0)}%`); nEmpate.position.set(...em(0.34, e));
    const [x, , z] = em(nivel, chance(nivel)); bola.position.x = x; bola.position.z = z;
    const maior = Math.max(1, ...conta); visitas.forEach((v, i) => { const n = 0.3 + ((i + 0.5) / 52) * 1.3; v.pontos(conta[i] ? [em(n, 0), em(n, (0.3 * conta[i]) / maior)] : []); });
    const n = Math.max(1, ultimos.length), certos = ultimos.filter((u) => u[1]).length; lc(`${br(100 * e, 0)}%`);
    ls(n < 200 ? 'juntando…' : `${br((100 * certos) / n, 0)}%`); ln(n < 200 ? 'juntando…' : br(ultimos.reduce((a, u) => a + u[0], 0) / n, 2));
  });
}
