import { br } from '../palco.js';
import { ESFREGAR } from './_dados-toque.js';
import { abrir, bracoDeLado, em, ponta } from './_braco-de-lado.js';

export const descricao = 'Um braço visto de lado esfrega uma mesa com uma esponja. A linha tracejada mostra onde ele acha que a mesa está. O rastro fica turquesa onde a força foi boa, laranja onde mal encostou e vermelho onde apertou demais.';
export const dica = 'Suba e desça a mesa em cada modo. No modo posição, 5 mm mudam tudo. No modo mola, mudam 1 N. No modo força, quase nada.';
export const opcoes = { plano: true, altura: 0.56, alvo: [0.36, 0, 0.14], proporcao: 1.35 };

const MODOS = [['posição', 'posição'], ['impedância', 'mola'], ['força', 'força']];
export default function (p) {
  const { COR, THREE } = p, dados = Object.fromEntries(Object.entries(ESFREGAR).map(([m, v]) => [m, Object.fromEntries(Object.entries(v).map(([e, d]) => [e, { ...d, q: abrir(d.q) }]))]));
  const esponja = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 24), p.material(COR.amarelo)); esponja.rotation.z = Math.PI / 2; esponja.position.x = 0.125; const pose = bracoDeLado(p, esponja), mesa = p.caixote(0.7, 0.3, 0.1, COR.apagado);
  const acha = p.linha([[0.05, -0.3, 0], [0.7, -0.3, 0]], COR.claro, 2, { tracejada: true }); acha.material.dashSize = 0.015; acha.material.gapSize = 0.01; p.rotulo('onde ele acha que a mesa está', [0.27, -0.3, -0.045], COR.claro);
  const rastro = Array.from({ length: 60 }, () => p.linha([], COR.turquesa, 6)), seta = p.seta([0, -0.25, 0], [0, -0.25, 0.1], COR.laranja, 0.006), rf = p.rotulo('', [0, 0, 0], COR.laranja);
  let modo = 0, feito; const troca = p.botao('Modo: posição', () => { modo = (modo + 1) % 3; troca.textContent = `Modo: ${MODOS[modo][1]}`; p.recomecar(); }, { destaque: true }), alt = p.faixa('Mesa fora do lugar', { min: -10, max: 10, passo: 5, valor: 5, unidade: ' mm', aoMudar: () => p.recomecar() });
  const lf = p.leitura('Força agora'), lm = p.leitura('Força média'), ll = p.leitura('Bem limpo'); let d;
  function mostrar(t) {
    const v = em(d.q, t), [x] = ponta(v), z = alt.valor / 1000, f = Math.max(0, v[4]); pose(v); esponja.scale.y = Math.max(0.3, 1 + v[3] / 0.03); esponja.position.x = 0.125 + v[3] / 2;
    const h = Math.min(0.2, 0.012 * f); seta.visible = f > 0.3; if (f > 0.3) seta.mover([x + 0.04, -0.25, z], [x + 0.04, -0.25, z + Math.max(0.02, h)]); rf.visible = f > 0.3; rf.texto(`${br(f, 1)} N`); rf.position.set(x + 0.09, -0.25, z + Math.max(0.03, h));
    const k = Math.min(60, Math.floor((t - 1) * 20)); for (; feito < k; feito++) { const a = em(d.q, 1 + feito / 20), b = em(d.q, 1 + (feito + 1) / 20), F = a[4]; if (F > 0.05) { rastro[feito].material.color.setHex(F > 10 ? COR.vermelho : F > 2 ? COR.turquesa : COR.laranja); rastro[feito].pontos([[ponta(a)[0], -0.2, z - 0.006], [ponta(b)[0], -0.2, z - 0.006]]); } }
    lf(`${br(f, 1)} N`); lm(`${br(d.media, 1)} N`); ll(`${br(100 * d.limpo, 0)}%`);
  }
  let relogio = 0; p.inicio(() => { d = dados[MODOS[modo][0]][alt.valor]; relogio = 0; feito = 0; rastro.forEach((l) => l.pontos([])); mesa.position.set(0.42, 0, alt.valor / 1000 - 0.05); mostrar(0); });
  p.quadro((_, dt) => { relogio += Math.max(0, dt); if (relogio > 5.2) p.recomecar(); else mostrar(Math.min(3.95, relogio)); });
}
