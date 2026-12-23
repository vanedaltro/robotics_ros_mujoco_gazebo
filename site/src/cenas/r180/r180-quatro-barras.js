import { br } from '../palco.js';
import { FISICA } from './modelo.js';
import { carregarR180 } from './cad.js';

export const descricao = 'O R180 agacha e levanta. Sobre a perna direita, quatro barras coloridas mostram a coxa, a biela, a canela e o corpo, com os dois círculos que definem onde o joelho fecha.';
export const dica = 'O ponto C está sempre no cruzamento dos dois círculos. Vá até o fim da perna esticada: o torque chega a zero e, depois de −16,52°, ela volta a encolher.';
export const opcoes = { camera: [0.012, -0.35, 0.11], alvo: [0.012, 0, 0.086] };

// Pinos na pose neutra, em metros, com origem no eixo do servo (r180.json): [x, z].
const B0 = [-0.016, -0.039], C0 = [-0.028, -0.039], D0 = [-0.025, -0.014], E0 = [0, -0.081];
const BC = Math.hypot(C0[0] - B0[0], C0[1] - B0[1]), CD = Math.hypot(C0[0] - D0[0], C0[1] - D0[1]);
const girar = (q, [x, z]) => [x * Math.cos(q) + z * Math.sin(q), -x * Math.sin(q) + z * Math.cos(q)];
const giroEntre = (a, b) => Math.atan2(a[1] * b[0] - a[0] * b[1], a[0] * b[0] + a[1] * b[1]);
const menos = (a, b) => [a[0] - b[0], a[1] - b[1]];

/** Onde ficam joelho, pino da biela e roda para o servo em q (rad). */
export function perna(q) {
  const B = girar(q, B0), [dx, dz] = menos(D0, B), dist = Math.hypot(dx, dz), a = (BC ** 2 - CD ** 2 + dist ** 2) / (2 * dist), h = Math.sqrt(BC ** 2 - a ** 2);
  // Dos dois cruzamentos, vale o do lado em que a perna foi montada: o mais perto do pino na pose neutra.
  const [C] = [1, -1].map((r) => [B[0] + (a * dx - r * h * dz) / dist, B[1] + (a * dz + r * h * dx) / dist]).sort((u, v) => Math.hypot(...menos(u, C0)) - Math.hypot(...menos(v, C0)));
  const canela = giroEntre(menos(C0, B0), menos(C, B)), biela = giroEntre(menos(C0, D0), menos(C, D0)), e = girar(canela, menos(E0, B0));
  return { B, C, E: [B[0] + e[0], B[1] + e[1]], canela, biela };
}
export const dzdq = (q) => (perna(q + 1e-5).E[1] - perna(q - 1e-5).E[1]) / 2e-5;
export const torqueServo = (q) => ((FISICA.m * FISICA.g) / 2) * Math.abs(dzdq(q));

export default async function (p) {
  const { COR } = p;
  const { corpo, pecas } = await carregarR180(p);
  p.piso(1.2, 24);
  for (const n of ['trunk', 'arm_right', 'shin_right', 'guide_right']) pecas[n].traverse((o) => { if (o.isMesh) Object.assign(o.material, { transparent: true, opacity: 0.4 }); });
  const Y = -0.078, por = (ref, [x, z]) => [ref[0] + x, Y, ref[1] + z];
  const barra = (cor, largura = 6, extra) => { const l = p.linha([], cor, largura, extra); l.material.depthTest = false; l.material.transparent = true; l.renderOrder = 6; return l; };
  const circulos = [barra(COR.claro, 1.5), barra(COR.claro, 1.5)], fixo = barra(COR.claro), coxa = barra(COR.laranja), canela = barra(COR.turquesa), biela = barra(COR.amarelo);
  const pinos = Object.fromEntries(['A', 'B', 'C', 'D', 'E'].map((n) => { const r = p.rotulo(n, [0, 0, 0], COR.claro); return [n, r]; }));
  [['corpo', COR.claro], ['coxa', COR.laranja], ['biela', COR.amarelo], ['canela', COR.turquesa]].forEach(([n, cor], i) => p.rotulo(n, [0.095, Y, 0.145 - i * 0.012], cor));

  let sozinho, fase;
  const servo = p.faixa('Ângulo do servo', { min: -18, max: 12.8, passo: 0.1, valor: 0, unidade: '°', aoMudar: () => { sozinho = false; rotular(); } });
  const botao = p.botao('', () => { sozinho = !sozinho; fase = Math.asin(Math.max(-1, Math.min(1, (servo.valor - 0.4) / 12.4))); rotular(); }, { destaque: true });
  const rotular = () => { botao.textContent = sozinho ? 'Parar de flexionar' : 'Flexionar sozinho'; };
  const torque = p.leitura('Torque em cada servo'), altura = p.leitura('Do servo ao eixo'), rende = p.leitura('A roda sobe');

  p.inicio(() => { sozinho = true; fase = 0; rotular(); });
  p.quadro((_, dt) => {
    // Flexão de 4 s entre −12° e +12,8°, a faixa usada no robô simulado.
    if (sozinho) { fase += (dt * Math.PI) / 2; servo.definir(0.4 + 12.4 * Math.sin(fase)); }
    const q = (servo.valor * Math.PI) / 180, { B, C, E, canela: gc, biela: gb } = perna(q);
    // A roda fica no lugar e o corpo é que sobe, desce e escorrega.
    const servoEm = [-E[0], 0.03 - E[1]];
    corpo.position.set(servoEm[0], 0, servoEm[1] - 0.081);
    for (const l of ['right', 'left']) {
      pecas[`arm_${l}`].rotation.y = q; pecas[`shin_${l}`].rotation.y = gc; pecas[`guide_${l}`].rotation.y = gb;
      pecas[`shin_${l}`].position.x = B[0]; pecas[`shin_${l}`].position.z = B[1] + 0.081;
    }
    const pt = { A: por(servoEm, [0, 0]), B: por(servoEm, B), C: por(servoEm, C), D: por(servoEm, D0), E: por(servoEm, E) };
    fixo.pontos([pt.A, pt.D]); coxa.pontos([pt.A, pt.B]); biela.pontos([pt.D, pt.C]); canela.pontos([pt.C, pt.B, pt.E]);
    [[pt.B, BC], [pt.D, CD]].forEach(([[x, , z], r], i) => circulos[i].pontos(Array.from({ length: 49 }, (_, k) => [x + r * Math.cos((k * Math.PI) / 24), Y, z + r * Math.sin((k * Math.PI) / 24)])));
    const lado = { A: [0.008, 0.004], B: [0.009, 0], C: [-0.009, -0.003], D: [-0.01, 0.004], E: [0.01, 0] };
    for (const [n, r] of Object.entries(pinos)) r.position.set(pt[n][0] + lado[n][0], Y, pt[n][2] + lado[n][1]);
    torque(`${br(torqueServo(q) * 1000, 1)} mN·m`); altura(`${br(-E[1] * 1000, 2)} mm`); rende(`${br(dzdq(q) * 1000, 1)} mm/rad`);
  });
}
