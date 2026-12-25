import { br } from '../palco.js';
import { FASES, G, KT, corFase } from './_motor.js';

export const descricao = 'As três correntes somam uma seta que gira. Vista do chão, ela roda sem parar, e as correntes são três senos. Vista de cima do ímã, ela fica parada, e sobram dois números constantes.';
export const dica = 'Aperte "Subir no ímã" e compare os dois gráficos. Depois mude o ângulo da corrente: só a parte em q vira torque.';
export const opcoes = { plano: true, altura: 3.7, alvo: [1.55, 0, -0.05], proporcao: 1.75 };

const I = 10, W = 1.3, VISTA = 7, R = 1.25; // A, rad/s na tela, s

export default function (p) {
  const { COR, THREE } = p, cores = corFase(COR), chao = p.adicionar(new THREE.Group());
  const anel = p.linha(Array.from({ length: 97 }, (_, k) => [R * Math.cos((k * Math.PI) / 48), 0.1, R * Math.sin((k * Math.PI) / 48)]), COR.risco, 1.5); chao.add(anel);
  const eixo = FASES.map((f, k) => { const l = p.linha([[0, 0.1, 0], [R * Math.cos(f), 0.1, R * Math.sin(f)]], cores[k], 1.5, { tracejada: true }), r = p.rotulo('ABC'[k], [1.42 * Math.cos(f), 0, 1.42 * Math.sin(f)], cores[k]); chao.add(l, r); return l; });
  const parcelas = cores.map((c) => { const s = p.seta([0, 0, 0], [1, 0, 0], c, 0.018); chao.add(s); return s; });
  const d = p.seta([0, 0, 0], [1, 0, 0], COR.claro, 0.018), q = p.seta([0, 0, 0], [0, 0, 1], COR.claro, 0.018), nd = p.rotulo('d (ímã)', [0, 0, 0]), nq = p.rotulo('q', [0, 0, 0]), corrente = p.seta([0, -0.3, 0], [1, -0.3, 0], COR.laranja, 0.04);
  const X0 = 1.95, L = 2.75, em = (z0) => (s, v) => [X0 + (L * s) / VISTA, 0, z0 + (0.62 * v) / 10], ea = em(0.85), eb = em(-0.95);
  for (const e of [ea, eb]) p.linha([e(0, 0), e(VISTA, 0)], COR.risco, 1.5);
  p.rotulo('do chão: A, B, C', [X0 + 0.75, 0, 1.68], COR.apagado); p.rotulo('do ímã: d e q', [X0 + 0.65, 0, -0.12], COR.apagado);
  const ca = cores.map((c) => p.linha([], c, 2.5)), cb = [COR.claro, COR.laranja].map((c) => p.linha([], c, 3));
  let em_cima = false, a = 0, vista = 0, passado = [];
  const b = p.botao('Subir no ímã', () => { a %= 2 * Math.PI; em_cima = !em_cima; b.textContent = em_cima ? 'Voltar para o chão' : 'Subir no ímã'; }, { destaque: true }), ang = p.faixa('Ângulo da corrente, a partir do ímã', { min: 0, max: 180, passo: 5, valor: 90, unidade: '°' });
  const ld = p.leitura('Corrente em d'), lq = p.leitura('Corrente em q'), lt = p.leitura('Torque');
  p.inicio(() => { a = 0; passado = []; for (let t = -VISTA; t < 0; t += 0.05) guardar(t * W, t); });
  function guardar(angulo, t) { const f = angulo + ang.valor * G; passado.push({ t, i: FASES.map((x) => I * Math.cos(f - x)), d: I * Math.cos(ang.valor * G), q: I * Math.sin(ang.valor * G) }); while (passado.length && passado[0].t < t - VISTA) passado.shift(); }
  p.quadro((t, dt) => {
    if (dt) { a += W * dt; guardar(a, t); } vista = p.tocando ? vista + (Number(em_cima) - vista) * Math.min(1, 5 * dt) : Number(em_cima);
    // De cima do ímã, o mundo gira ao contrário e d fica na horizontal.
    const mundo = -a * vista, giro = a + mundo, f = giro + ang.valor * G; chao.rotation.y = -mundo;
    const i = FASES.map((x) => I * Math.cos(a + ang.valor * G - x)); parcelas.forEach((s, k) => s.mover([0, 0, 0], [(0.8 * i[k] * Math.cos(FASES[k])) / I, 0, (0.8 * i[k] * Math.sin(FASES[k])) / I]));
    const pt = (r, x, y = 0) => [r * Math.cos(x), y, r * Math.sin(x)]; d.mover([0, 0, 0], pt(1.1, giro)); q.mover([0, 0, 0], pt(1.1, giro + Math.PI / 2)); corrente.mover([0, -0.3, 0], pt(1.0, f, -0.3)); nd.position.set(...pt(1.28, giro, -0.4)); nq.position.set(...pt(1.24, giro + Math.PI / 2, -0.4));
    const t0 = passado.at(-1)?.t ?? 0, s = (o) => VISTA - (t0 - o.t); ca.forEach((l, k) => l.pontos(passado.map((o) => ea(s(o), o.i[k])))); cb.forEach((l, k) => l.pontos(passado.map((o) => eb(s(o), k ? o.q : o.d))));
    const id = I * Math.cos(ang.valor * G), iq = I * Math.sin(ang.valor * G); ld(`${br(id, 1)} A`); lq(`${br(iq, 1)} A`); lt(`${br(KT * iq, 3)} N·m`);
  });
}
