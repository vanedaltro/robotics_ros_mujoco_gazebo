import { br, limitar } from '../palco.js';
import { R180, EQUILIBRIO } from '../r180/modelo.js';
import { carregarR180 } from '../r180/cad.js';
import { lqr } from '../r180/_lqr.js';
import { rad, graus } from '../estimacao/_comum.js';

export const descricao = 'Dois R180 com o mesmo defeito, a inclinação lida errada, tentam ficar sobre uma marca. Um usa só o LQR; o outro soma uma correção com limite. As barras mostram quanto cada parte manda no torque.';
export const dica = 'Espere uns segundos: o LQR sozinho para longe da marca. Depois ponha o sabotador: ele leva o robô para longe, mas não derruba. Com a fatia em 25 e a ordem trocada, derruba.';
export const opcoes = { camera: [0.1, -0.86, 0.33], alvo: [0.09, 0.02, 0.1] };

const LIMITE = 0.025, K = lqr([0.1, 0.2, rad(3), 1], 0.0125), PESOS = [1.45, 0.51, -1.79, -0.66, 0.01], ESCALA = [0.1, 0.3, rad(6), 2];
/** Lei do capítulo. `quem`: nada, correcao (os cinco números aprendidos) ou sabotador. `ordem`: soma ou corta (o erro da primeira versão). */
export function lei(cfg) {
  return (r) => {
    const lido = [r.x, r.v, r.phi + rad(cfg.vies), r.w], base = -K.reduce((s, k, i) => s + k * lido[i], 0), F = cfg.fatia / 1000;
    const extra = cfg.quem === 'nada' ? 0 : cfg.quem === 'sabotador' ? -Math.sign(base) * F : F * Math.tanh(PESOS[4] + PESOS.slice(0, 4).reduce((s, w, i) => s + (w * lido[i]) / ESCALA[i], 0));
    const total = limitar((cfg.ordem === 'corta' ? limitar(base, -LIMITE, LIMITE) : base) + extra, -LIMITE, LIMITE);
    r.partes = [base, extra, total]; return total;
  };
}

export default async function (p) {
  const { COR } = p, cfg = { vies: 1, fatia: 10, quem: 'correcao', ordem: 'soma' }, so = { ...cfg, quem: 'nada' };
  p.piso(1.6, 32);
  const cads = [await carregarR180(p), await carregarR180(p)], modelos = [new R180({ lei: lei(so) }), new R180({ lei: lei(cfg) })], Y = [0.16, -0.1], NOMES = ['só o LQR', 'LQR + correção'];
  const nomes = Y.map((y, i) => { p.linha([[0, y - 0.09, 0.001], [0, y + 0.09, 0.001]], COR.laranja, 4); return p.rotulo(NOMES[i], [0, y, i ? 0.05 : 0.17], i ? COR.turquesa : COR.claro); });
  cads[0].robo.traverse((o) => { if (o.isMesh) o.material.color.setHex(COR.apagado); });
  const BX = 0.31, barras = ['LQR pede', 'correção', 'motor'].map((nome, i) => { const z = 0.185 - 0.055 * i, b = p.caixote(1, 0.004, 0.022, [COR.azul, COR.laranja, COR.turquesa][i]); b.position.set(BX, -0.1, z); p.rotulo(nome, [BX - 0.1, -0.1, z]).center.set(1, 0.5); return b; });
  for (const v of [-25, 0, 25]) { const x = BX + v * 0.0034; p.linha([[x, -0.1, 0.055], [x, -0.1, 0.2]], v ? COR.vermelho : COR.apagado, 1.5); p.rotulo(v ? br(v, 0) : '0', [x, -0.1, 0.04]); }

  const muda = { aoMudar: () => p.recomecar() };
  const quem = p.escolha('Quem soma', [['correcao', 'Correção aprendida'], ['sabotador', 'Sabotador, sempre contra']], muda), fatia = p.faixa('Fatia que ele pode somar', { min: 0, max: 25, passo: 1, valor: 10, unidade: 'mN·m', ...muda }), vies = p.faixa('Inclinação lida errada', { min: -1.5, max: 1.5, passo: 0.1, valor: 1, unidade: '°', casas: 1, ...muda }), ordem = p.escolha('Ordem da conta', [['soma', 'Soma e depois limita'], ['corta', 'Limita o LQR antes']], muda);
  p.botao('Empurrar os dois', () => modelos.forEach((m) => { if (!m.caido) m.empurrar(0.045); }), { destaque: true });
  const l0 = p.leitura('Só o LQR'), l1 = p.leitura('Com a soma');
  p.inicio(() => { Object.assign(cfg, { quem: quem.valor, fatia: fatia.valor, vies: vies.valor, ordem: ordem.valor }); so.vies = vies.valor; modelos.forEach((m) => { m.zerar(graus(EQUILIBRIO) + 3); m.partes = [0, 0, 0]; }); nomes[1].texto(quem.valor === 'correcao' ? NOMES[1] : 'LQR + sabotador'); });
  p.fisica(0.001, () => modelos.forEach((m) => m.passo()));
  p.quadro(() => {
    modelos.forEach((m, i) => { nomes[i].center.set(1, 0.5); cads[i].robo.position.set(limitar(m.x, -0.5, 0.5), Y[i], 0); cads[i].corpo.rotation.y = m.pitch; cads[i].rodas.forEach((r) => { r.rotation.y = m.giro; }); nomes[i].position.x = limitar(m.x, -0.5, 0.5) - 0.06; (i ? l1 : l0)(m.caido ? 'caiu' : `a ${br(Math.abs(1000 * m.x), 0)} mm da marca`); });
    modelos[1].partes.forEach((v, i) => { const mN = limitar(1000 * v, -29, 29) * 0.0034; barras[i].scale.x = Math.max(0.001, Math.abs(mN)); barras[i].position.x = BX + mN / 2; });
  });
}
