import { br, limitar, rk4 } from '../palco.js';
import { GRAU, montarAviao } from './_comum.js';
import { cargas, derivada, equilibrio, pontoDeVoo } from './_aviao.js';

export const descricao = 'O avião está abaixo da altura pedida e o piloto automático do capítulo o traz de volta. A linha tracejada é a altura pedida; o rastro é o caminho dele.';
export const dica = 'Peça 1 m, depois 20 m de uma vez: ele chega, mas só porque o modelo não sabe estolar. Agora peça os mesmos 20 m em rampa.';
export const opcoes = { camera: [-0.3, -4.8, 1.5], alvo: [-0.3, 0, 1.05], proporcao: 1.45 };

// Ganhos do LQR para profundor e tração; colunas u, w, q, arfagem e D. A chave é o preço do motor.
const GANHOS = {
  1: [[0.08196027, -0.00392948, -0.20354104, -1.78751134, 0.14083888], [0.64708828, -0.00211313, -0.01533841, -0.13404842, -0.32138482]],
  100: [[0.0640430025, -0.00296141174, -0.204141302, -1.81146025, 0.156745066], [0.0147151117, -0.000259938665, -0.000119170573, 0.00344498302, -0.00928422684]],
};
const ESTADOS = [3, 5, 10, 7, 2], RAMPA = 1.5, CL_MAX = 1.2, [X0, U0] = pontoDeVoo(14, 0, ...equilibrio(14));

/** Voo de recuperação: `passo(h)` avança e devolve o estado. D = 0 é a altura pedida no fim. */
export function criarVoo(falta, preco = 1, rampa = false) {
  const v = { x: [...X0], t: 0, alvo: 0, CL: 0, menorV: 14, maiorCL: 0, nariz: 0 }; v.x[2] = falta;
  const comando = (x, alvo) => { const z = ESTADOS.map((i) => x[i] - X0[i]); z[4] = x[2] - alvo; const [e, m] = GANHOS[preco].map((k) => k.reduce((a, g, i) => a + g * z[i], 0)); return [limitar(U0[0] - e, -0.35, 0.35), 0, 0, limitar(U0[3] - m, 0, 12)]; };
  v.passo = (h) => {
    v.alvo = rampa ? Math.max(0, falta - RAMPA * v.t) : 0;
    v.x = rk4((x) => derivada(x, comando(x, v.alvo)), v.x, h); v.t += h;
    const a = cargas(v.x.slice(3, 6), v.x.slice(9), comando(v.x, v.alvo));
    v.CL = a.CL; v.menorV = Math.min(v.menorV, a.V); v.maiorCL = Math.max(v.maiorCL, a.CL); v.nariz = Math.max(v.nariz, v.x[7]); v.alfa = Math.max(v.alfa ?? 0, a.alfa);
  };
  return v;
}

export default function (p) {
  const { COR } = p;
  const aviao = montarAviao(p), aviso = p.rotulo('a asa de verdade estolaria', [0, 0, 0], COR.laranja); aviao.grupo.scale.setScalar(0.55);
  p.linha([[-4, 0, 2], [4, 0, 2]], COR.claro, 2, { tracejada: true }); p.rotulo('altura pedida', [-1.6, 0, 2.17]);
  const marcas = Array.from({ length: 9 }, (_, i) => ({ l: p.linha([[0, 0, -0.35], [0, 0, -0.22]], COR.apagado, 2), i }));
  const falta = p.faixa('Quanto subir', { min: 1, max: 20, passo: 1, valor: 20, unidade: 'm', casas: 0, aoMudar: () => p.recomecar() });
  const jeito = p.escolha('Pedido', [['vez', 'Tudo de uma vez'], ['rampa', 'Em rampa, 1,5 m/s']], { aoMudar: () => p.recomecar() });
  const preco = p.escolha('Preço do motor', [['1', '1, o do capítulo'], ['100', '100, motor caro']], { aoMudar: () => p.recomecar() });
  const lf = p.leitura('Ainda falta'), lv = p.leitura('Menor velocidade'), lc = p.leitura('Maior C_L (limite 1,2)'), ln = p.leitura('Nariz, no máximo');
  let voo, escala, pontos;
  p.inicio(() => { voo = criarVoo(falta.valor, Number(preco.valor), jeito.valor === 'rampa'); escala = Math.min(0.4, 2 / falta.valor); pontos = []; });
  p.fisica(0.01, (h) => { if (voo.t > (jeito.valor === 'rampa' ? falta.valor / RAMPA : 0) + 13) { p.recomecar(); return; } voo.passo(h); if (Math.round(voo.t * 100) % 4 === 0) pontos.push([voo.x[0], voo.x[2]]); });
  const linha = p.linha([], COR.turquesa, 3);
  p.quadro((_, dt) => {
    const { x } = voo, z = 2 - escala * x[2];
    aviao.grupo.position.set(0, 0, z); aviao.grupo.rotation.y = -x[7]; aviao.helice.rotation.x += 12 * dt;
    linha.pontos(pontos.map(([n, d]) => [(n - x[0]) * escala, 0, 2 - escala * d]).filter((q) => q[0] > -4));
    marcas.forEach(({ l, i }) => { l.position.x = (((i - x[0] * escala) % 9) + 9) % 9 - 4.5; });
    aviso.visible = voo.CL > CL_MAX; aviso.position.set(0, 0, z + 0.62);
    lf(`${br(x[2], 1)} m`); lv(`${br(voo.menorV, 1)} m/s`); lc(br(voo.maiorCL, 2)); ln(`${br(voo.nariz / GRAU, 0)}°`);
  });
}
