import { br } from '../palco.js';
import { angulos, braco } from './_braco.js';
import { PLANOS } from './_dados-moveit.js';

export const descricao = 'O braço de cinco juntas leva a mão de um lado para o outro de uma parede, seguindo planos do MoveIt. Uma linha mostra por onde a ponta passou. Com uma peça na mão que o planejador não conhece, a peça entra na parede e fica vermelha.';
export const dica = 'Troque o plano. O mais lento chega igual, só passeia. Compare depois a peça escondida com a peça avisada: a mão passa, e o que ela segura não.';
export const opcoes = { camera: [1.35, -1.0, 0.85], alvo: [0.25, 0, 0.27], proporcao: 1.35 };

const NOMES = [['rapido', 'o mais rápido'], ['passeio', 'o mais lento'], ['escondida', 'peça escondida'], ['avisada', 'peça avisada']];
export default function (p) {
  const { COR, THREE } = p, dados = Object.fromEntries(Object.entries(PLANOS).map(([n, d]) => { const j = angulos(d.q), f = angulos(d.folga), q = new Float32Array(28 * f.length); f.forEach((_, k) => { q.set(j.subarray(5 * k, 5 * k + 5), 28 * k); q[28 * k + 5] = q[28 * k + 6] = 0.015; }); return [n, { q, f }]; }));
  const mesa = p.caixote(1, 1.4, 0.05, COR.fundo); mesa.position.set(0.35, 0, -0.03); const parede = p.malha(new THREE.BoxGeometry(0.5, 0.04, 0.35), COR.apagado, { transparent: true, opacity: 0.75 }); parede.position.set(0.38, 0, 0.175);
  const b = braco(p, []), carga = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.03), p.material(COR.laranja)), rastro = p.linha([], COR.turquesa, 4), v = new THREE.Vector3(); carga.position.set(0.09, 0, 0); b.mao.add(carga);
  let qual = 0, d, t, trilha; const botao = p.botao('Plano: o mais rápido', () => { qual = (qual + 1) % 4; botao.textContent = `Plano: ${NOMES[qual][1]}`; p.recomecar(); }, { destaque: true }), lt = p.leitura('Tempo'), lf = p.leitura('Folga até a parede'), lm = p.leitura('Menor folga do plano');
  const mm = (x) => (x < 0 ? `${br(-1000 * x, 0)} mm dentro` : `${br(1000 * x, 0)} mm`), dur = () => 0.04 * (d.f.length - 1);
  function mostrar() { const s = Math.min(t, dur()), k = Math.round(s / 0.04); b.pose(d.q, s / 0.04); lt(`${br(s, 1)} s`); lf(mm(d.f[k])); carga.material.color.set(d.f[k] < 0 ? COR.vermelho : COR.laranja); rastro.pontos(trilha.slice(0, k + 1)); }
  p.inicio(() => { d = dados[NOMES[qual][0]]; t = 0; carga.visible = qual > 1; lm(mm(Math.min(...d.f))); trilha = Array.from(d.f, (_, k) => { b.pose(d.q, k); b.mao.updateWorldMatrix(true, false); return b.mao.localToWorld(v.set(0.06, 0, 0)).toArray(); }); mostrar(); });
  p.quadro((_, dt) => { if (dt <= 0) return; t += dt; if (t > dur() + 1.5) p.recomecar(); else mostrar(); });
}
