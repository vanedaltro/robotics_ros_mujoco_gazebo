import { br } from '../palco.js';
import { FISICA, EQUILIBRIO } from './modelo.js';
import { carregarR180 } from './cad.js';

export const descricao = 'O CAD do R180 com as peças afastadas umas das outras e o nome de cada uma. Uma bola laranja marca o centro de massa do corpo, 82 milímetros acima do eixo.';
export const dica = 'Separe as peças para ler os nomes. Junte de novo e incline: a bola laranja é o centro de massa, e a conta de guardanapo aparece embaixo.';
export const opcoes = { camera: [0.34, -0.42, 0.24], alvo: [0, -0.012, 0.112] };
export const estatica = true;

// Para onde cada peça sai quando o leitor separa o robô, em metros.
const SAIDA = { head: [0, 0, 0.075], trunk: [0, 0, 0.02], arm_right: [0.03, -0.045, 0.01], shin_right: [0, -0.06, -0.012], wheel_right: [0, -0.095, 0], arm_left: [0.03, 0.045, 0.01], shin_left: [0, 0.06, -0.012], wheel_left: [0, 0.095, 0], guide_right: [-0.05, -0.05, 0.015], guide_left: [-0.05, 0.05, 0.015] };
const NOMES = { head: ['cabeça · 82 g', [0, 0, 0.065]], trunk: ['tronco, com IMU e servos · 154 g', [0.02, 0, 0.032]], arm_right: ['coxa', [0.018, 0, -0.03]], shin_right: ['canela, com motor e encoder', [0.075, -0.01, -0.02]], wheel_right: ['roda · 11 g, raio de 30 mm', [-0.01, -0.01, 0.043]], guide_right: ['biela', [-0.022, 0, 0.004]] };

export default async function (p) {
  const { COR } = p;
  const { corpo, pecas } = await carregarR180(p);
  p.piso(1.2, 24);
  const casa = Object.fromEntries(Object.entries(pecas).map(([n, o]) => [n, o.position.clone()]));
  const rotulos = Object.entries(NOMES).map(([n, [texto, fora]]) => { const r = p.rotulo(texto, fora); pecas[n].add(r); return r; });
  const massa = p.bola(0.006, COR.laranja), prumo = p.linha([], COR.laranja, 2.5), eixo = p.linha([], COR.claro, 1.5, { tracejada: true });
  massa.material.depthTest = prumo.material.depthTest = false; massa.renderOrder = prumo.renderOrder = 5;

  const separar = p.faixa('Separar as peças', { min: 0, max: 100, passo: 1, valor: 100, unidade: '%', aoMudar: atualizar });
  const pitch = p.faixa('Inclinação θ', { min: -15, max: 15, passo: 0.1, valor: 0, unidade: '°', aoMudar: atualizar });
  const braco = p.leitura('Peso fora do eixo'), torque = p.leitura('O peso torce com'), motores = p.leitura('Os dois motores dão');
  motores('50 mN·m');

  function atualizar() {
    const s = separar.valor / 100, th = (pitch.valor * Math.PI) / 180, phi = th - EQUILIBRIO, { m, g, l } = FISICA;
    for (const [n, o] of Object.entries(pecas)) o.position.copy(casa[n]).addScaledVector(new p.THREE.Vector3(...SAIDA[n]), s);
    corpo.rotation.y = th;
    rotulos.forEach((r) => { r.visible = s > 0.5; });
    const x = l * Math.sin(phi), z = 0.03 + l * Math.cos(phi);
    massa.position.set(x, 0, z);
    prumo.pontos([[x, 0, z], [x, 0, 0.001]]); eixo.pontos([[0, 0, 0.001], [0, 0, 0.19]]);
    massa.visible = prumo.visible = eixo.visible = s < 0.5; // pontos() reacende a linha, por isso vem depois
    braco(`${br(x * 1000, 1)} mm`); torque(`${br(m * g * x * 1000, 1)} mN·m`);
    p.desenhar();
  }
  atualizar();
}
