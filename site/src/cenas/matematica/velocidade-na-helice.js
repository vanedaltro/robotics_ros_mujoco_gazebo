import { br } from '../palco.js';
import { amostrar, graus } from './_comum.js';

export const descricao = 'Um drone sobe em hélice. Uma seta laranja mostra a velocidade média entre o instante zero e h segundos depois; ela gira até coincidir com a tangente quando h encolhe.';
export const dica = 'Leve h até perto de zero, pelos dois lados. No zero exato a conta é 0/0, mas a seta já tinha mostrado para onde ia.';
export const opcoes = { camera: [4.6, -3, 2.3], alvo: [0.2, 0.25, 0.1] };
export const estatica = true;

const r = (t) => [Math.cos(t), Math.sin(t), t / 2];
const V = [0, 1, 0.5]; // derivada em t = 0

export default function (p) {
  const { COR } = p;
  const P = r(0), somar = (a, v, k = 1) => a.map((c, i) => c + k * v[i]);
  p.linha([[0, 0, -1.7], [0, 0, 1.9]], COR.risco, 1.5);
  p.linha(amostrar(-3.3, 3.6, 120, r), COR.apagado, 2.5).material.depthWrite = false; // o arco claro passa por cima
  p.bola(0.06, COR.claro).position.set(...P); p.rotulo('P (agora)', [1.05, -0.35, -0.12]);
  p.linha([somar(P, V, -1.5), somar(P, V, 1.7)], COR.turquesa, 1.2, { tracejada: true });
  p.seta(P, somar(P, V), COR.turquesa, 0.022); p.rotulo('tangente', somar(P, V, 1.25), COR.turquesa);
  const drone = p.bola(0.08, COR.laranja), nome = p.rotulo('Q', [0, 0, 0], COR.laranja);
  const arco = p.linha([], COR.claro, 4), corda = p.linha([], COR.laranja, 1.5, { tracejada: true });
  arco.renderOrder = 1;
  const media = p.seta(P, somar(P, V), COR.laranja, 0.03);

  const h = p.faixa('Intervalo h', { min: -3, max: 3, passo: 0.05, valor: 1.5, unidade: 's', aoMudar: atualizar });
  const vetor = p.leitura('Velocidade média (m/s)'), rapidez = p.leitura('Módulo'), angulo = p.leitura('Ângulo até a tangente');

  function atualizar() {
    const dt = h.valor, Q = r(dt);
    drone.position.set(...Q); nome.position.set(Q[0], Q[1], Q[2] + 0.25);
    arco.pontos(dt ? amostrar(0, dt, 30, r) : []); corda.pontos(dt ? [P, Q] : []);
    media.visible = dt !== 0;
    if (!dt) { vetor('0/0: não dá para dividir'); rapidez('sem valor'); angulo('sem valor'); p.desenhar(); return; }
    const v = Q.map((c, i) => (c - P[i]) / dt), n = Math.hypot(...v);
    media.mover(P, somar(P, v));
    vetor(`(${v.map((c) => br(c, 3)).join('; ')})`); rapidez(`${br(n, 3)} m/s`);
    angulo(`${br(graus(Math.acos(Math.min(1, v.reduce((s, c, i) => s + c * V[i], 0) / (n * Math.hypot(...V))))), 1)}°`);
    p.desenhar();
  }
  atualizar();
}
