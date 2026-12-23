import { br } from '../palco.js';
import { rad } from './_comum.js';

export const descricao = 'No chão, a força F e uma roda que você gira. A sombra de F sobre a linha da roda é o produto escalar. Uma seta vertical mostra o produto vetorial.';
export const dica = 'Gire a roda até 53° e a seta azul some; em 143° quem some é a turquesa. Passe do ângulo de F e a azul vira para baixo.';
export const opcoes = { camera: [4.6, -9.2, 8.2], alvo: [0.9, 0.9, 0.3] };
export const estatica = true;

export default function (p) {
  const { COR } = p;
  p.piso(18, 18);
  p.rotulo('x', [6.6, 0, 0]); p.rotulo('y', [0, 6.6, 0]);
  p.linha([[-6, 0, 0], [6.3, 0, 0]], COR.apagado, 1.2); p.linha([[0, -6, 0], [0, 6.3, 0]], COR.apagado, 1.2);
  const roda = p.roda(0.55, 0.22, COR.risco); roda.position.z = 0.55; roda.rotation.order = 'ZYX';
  const trilho = p.linha([], COR.claro, 1.5, { tracejada: true });
  const F = p.seta([0, 0, 0], [3, 4, 0], COR.claro, 0.07), nomeF = p.rotulo('F');
  const aoLongo = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.1), sobra = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.06);
  const giro = p.seta([0, 0, 0], [0, 0, 1], COR.azul, 0.07), nomeGiro = p.rotulo('û × F', [0, 0, 0], COR.azul), nomeU = p.rotulo('û');

  // Quando a seta aponta para baixo, o piso não pode escondê-la.
  giro.traverse((o) => { if (o.material) Object.assign(o.material, { transparent: true, depthTest: false }); });

  const fx = p.faixa('F para a frente', { min: -5, max: 5, passo: 0.5, valor: 3, unidade: 'N', aoMudar: atualizar });
  const fy = p.faixa('F para o lado', { min: -5, max: 5, passo: 0.5, valor: 4, unidade: 'N', aoMudar: atualizar });
  const rumo = p.faixa('Rumo da roda', { min: 0, max: 360, passo: 1, valor: 30, unidade: '°', aoMudar: atualizar });
  const modulo = p.leitura('Módulo de F'), escalar = p.leitura('û · F (ao longo da roda)'), vetorial = p.leitura('û × F (vertical)');

  function atualizar() {
    const f = [fx.valor, fy.valor], u = [Math.cos(rad(rumo.valor)), Math.sin(rad(rumo.valor))];
    const dentro = f[0] * u[0] + f[1] * u[1], fora = u[0] * f[1] - u[1] * f[0], z = 0.1;
    const pe = [dentro * u[0], dentro * u[1], z], ponta = [...f, z];
    roda.rotation.z = rad(rumo.valor);
    trilho.pontos([[-7 * u[0], -7 * u[1], 0.02], [7 * u[0], 7 * u[1], 0.02]]);
    nomeU.position.set(2.8 * u[0] + 0.6 * u[1], 2.8 * u[1] - 0.6 * u[0], 0);
    F.mover([0, 0, z], ponta); nomeF.position.set(f[0] * 1.1, f[1] * 1.1, 0.3);
    aoLongo.mover([0, 0, z], pe); sobra.mover(pe, ponta);
    giro.mover([0, 0, 0], [0, 0, fora]);
    nomeGiro.visible = Math.abs(fora) > 0.05; nomeGiro.position.set(0, 0, fora + 0.4 * Math.sign(fora));
    modulo(`${br(Math.hypot(...f), 2)} N`); escalar(`${br(dentro, 3)} N`); vetorial(`${br(fora, 3)} N`);
    p.desenhar();
  }
  atualizar();
}
