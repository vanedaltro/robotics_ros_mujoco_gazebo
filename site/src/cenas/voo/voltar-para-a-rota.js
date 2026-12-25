import { br, limitar, rk4 } from '../palco.js';
import { GRAU, montarAviao } from './_comum.js';
import { derivada, equilibrio, pontoDeVoo } from './_aviao.js';

export const descricao = 'O avião começa à direita da rota, já apontado para o norte. O piloto inclina as asas, muda o rumo, volta e nivela em cima da linha.';
export const dica = 'Compare 10 m e 30 m com o piloto do capítulo: mais desvio pede mais asa, e ele afunda. Depois limite o desvio que o piloto enxerga e veja a mesma volta, sem drama.';
export const opcoes = { camera: [-4.2, -1.1, 2.7], alvo: [0.9, -1.1, -0.1], proporcao: 1.35 };

// Ganhos do LQR para aileron e leme; colunas v, p, r, rolagem, rumo e leste. A chave é o peso do desvio.
const GANHOS = {
  0.02: [[0.06180944, 0.05419149, 0.05529707, 0.76375284, 1.20853497, 0.04023608], [0.01466321, 0.00131576, -0.12398567, -0.06628473, -0.63594309, -0.01781989]],
  0.5: [[0.16595338, 0.06421595, 0.09686624, 1.05095946, 2.9347587, 0.1937762], [-0.04070343, -0.00374787, -0.14581015, -0.2132745, -1.55371153, -0.10186095]],
};
const ESTADOS = [4, 9, 11, 6, 8, 1], [X0, U0] = pontoDeVoo(14, 0, ...equilibrio(14));

/** Volta à rota com o modelo completo. `limite` corta o desvio que o piloto enxerga, em m. */
export function criarVoo(desvio, peso = 0.02, limite = Infinity) {
  const v = { x: [...X0], t: 0, rolagem: 0, perda: 0, saiu: false }; v.x[1] = desvio;
  const comando = (x) => { const z = ESTADOS.map((i) => x[i]); z[5] = limitar(z[5], -limite, limite); const [a, l] = GANHOS[peso].map((k) => limitar(-k.reduce((s, g, i) => s + g * z[i], 0), -0.25, 0.25)); return [U0[0], a, l, U0[3]]; };
  v.passo = (h) => {
    if (v.saiu) return;
    const novo = rk4((x) => derivada(x, comando(x)), v.x, h);
    if (!novo.every(Number.isFinite) || Math.abs(novo[6]) > 1.45 || Math.abs(novo[7]) > 1.2) { v.saiu = true; return; }
    v.x = novo; v.t += h; v.rolagem = Math.max(v.rolagem, Math.abs(novo[6])); v.perda = Math.max(v.perda, novo[2]);
  };
  return v;
}

export default function (p) {
  const { COR } = p, K = 0.085;
  const aviao = montarAviao(p), piso = p.piso(9, 36), feito = p.linha([], COR.turquesa, 3), prumo = p.linha([], COR.apagado, 2), aviso = p.rotulo('saiu da faixa em que o modelo vale', [0, 0, 0], COR.laranja);
  aviao.grupo.rotation.order = 'ZYX'; aviao.grupo.scale.setScalar(0.42); piso.position.z = -1;
  p.linha([[-6, 0, 0], [9, 0, 0]], COR.laranja, 3, { tracejada: true }); p.rotulo('rota', [2.6, 0, 0.16], COR.laranja);
  const desvio = p.faixa('Desvio na partida', { min: 1, max: 30, passo: 1, valor: 10, unidade: 'm', casas: 0, aoMudar: () => p.recomecar() });
  const piloto = p.escolha('Piloto', [['normal', 'O do capítulo'], ['limitado', 'Enxerga no máximo 8 m'], ['afobado', 'Com pressa: peso 0,5']], { aoMudar: () => p.recomecar() });
  const ld = p.leitura('Desvio agora'), lr = p.leitura('Maior inclinação'), lh = p.leitura('Altura perdida');
  let voo, pontos, fim;
  p.inicio(() => { voo = criarVoo(desvio.valor, piloto.valor === 'afobado' ? 0.5 : 0.02, piloto.valor === 'limitado' ? 8 : Infinity); pontos = []; fim = 0; });
  p.fisica(0.01, (h) => { if (voo.t > 13 || voo.saiu) { if ((fim += h) > 1.5) p.recomecar(); return; } voo.passo(h); if (Math.round(voo.t * 100) % 4 === 0) pontos.push(voo.x.slice(0, 3)); });
  p.quadro((_, dt) => {
    const { x } = voo, lugar = (q) => [(q[0] - x[0]) * K, -q[1] * K, -q[2] * K];
    aviao.grupo.position.set(...lugar(x)); aviao.grupo.rotation.set(x[6], -x[7], -x[8]); aviao.helice.rotation.x += 12 * dt;
    piso.position.x = -((x[0] * K) % 0.5); feito.pontos(pontos.map(lugar)); const a = lugar(x); prumo.pontos([a, [a[0], a[1], -1]]);
    aviso.visible = voo.saiu; aviso.position.set(a[0], a[1], a[2] + 0.5);
    ld(`${br(x[1], 1)} m`); lr(`${br(voo.rolagem / GRAU, 0)}°`); lh(`${br(voo.perda, 1)} m`);
  });
}
