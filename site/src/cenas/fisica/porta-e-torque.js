import { br } from '../palco.js';
import { rad } from './_comum.js';

export const descricao = 'Uma porta vista de cima, com uma força de 10 newtons aplicada onde o leitor escolher e no ângulo que escolher. Só a parte perpendicular à porta faz girar; a outra empurra a dobradiça.';
export const dica = 'Leve a mão até perto da dobradiça e veja o tempo. Depois volte para a ponta e deite a força: ela continua com 10 N, mas a parte turquesa, que gira a porta, encolhe.';
export const opcoes = { camera: [0.42, -1.35, 2.15], alvo: [0.42, 0.08, 0.2], proporcao: 1.35 };

const L = 0.8, M = 9, F = 10, I = (M * L * L) / 3, ESCALA = 0.045, ALTO = 0.55; // m, kg, N, kg·m², m por N, m

export default function (p) {
  const { THREE, COR } = p;
  p.piso(4, 16);
  const batente = p.caixote(0.07, 0.07, ALTO + 0.05, COR.apagado); batente.position.set(-0.04, 0, ALTO / 2);
  p.rotulo('dobradiça', [-0.12, 0, ALTO + 0.12]);
  p.linha(Array.from({ length: 31 }, (_, i) => { const a = (i * Math.PI) / 60; return [L * Math.cos(a), L * Math.sin(a), 0.01]; }), COR.risco, 2.5);
  const porta = p.adicionar(new THREE.Group()), folha = p.caixote(L, 0.035, ALTO, COR.claro); folha.position.set(L / 2, 0.018, ALTO / 2); porta.add(folha);
  const z = ALTO * 0.75;
  const forca = p.seta([0, 0, 0], [0, 1, 0], COR.laranja, 0.012), util = p.seta([0, 0, 0], [0, 1, 0], COR.turquesa, 0.012), perdida = p.seta([0, 0, 0], [0, 1, 0], COR.apagado, 0.012);
  const nF = p.rotulo('10 N', [0, 0, 0], COR.laranja), nU = p.rotulo('gira', [0, 0, 0], COR.turquesa), nP = p.rotulo('não gira', [0, 0, 0]);
  porta.add(forca, util, perdida, nF, nU, nP);

  let phi, w, t;
  const fechar = () => { phi = w = t = 0; };
  const r = p.faixa('Distância da dobradiça', { min: 5, max: 80, passo: 1, valor: 80, unidade: 'cm', aoMudar: fechar });
  const teta = p.faixa('Ângulo da força', { min: 0, max: 90, passo: 1, valor: 60, unidade: '°', aoMudar: fechar });
  p.botao('Empurrar de novo', fechar, { destaque: true });
  const lerP = p.leitura('Parte que gira'), lerT = p.leitura('Torque'), lerA = p.leitura('Tempo até abrir 90°');
  p.inicio(fechar);

  const torque = () => (r.valor / 100) * F * Math.sin(rad(teta.valor));
  p.fisica(0.002, (h) => { t += h; if (t < 0.6 || phi >= Math.PI / 2) return; w += (h * torque()) / I; phi = Math.min(Math.PI / 2, phi + h * w); });
  p.quadro(() => {
    const a = rad(teta.valor), x = r.valor / 100, S = F * ESCALA, c = S * Math.cos(a), s = S * Math.sin(a);
    porta.rotation.z = phi;
    // A força chega de fora e termina no ponto da mão. As duas partes dela saem do mesmo ponto de partida.
    forca.mover([x + c, -s, z], [x, 0, z]); util.mover([x, -s, z], [x, 0, z]); perdida.mover([x + c, -s, z], [x, -s, z]);
    util.visible = s > 0.02 && c > 0.012; perdida.visible = c > 0.02 && s > 0.012;
    nF.position.set(x + c * 0.5 + 0.1, -s * 0.5 + 0.02, z); nU.position.set(x - 0.07, -s * 0.6, z); nU.visible = util.visible && s > 0.08;
    nP.position.set(x + c / 2, -s - 0.07, z); nP.visible = perdida.visible && c > 0.12;
    const T = torque();
    lerP(`${br(F * Math.sin(a), 1)} N`); lerT(`${br(T, 2)} N·m`); lerA(T < 1e-6 ? 'nunca' : `${br(Math.sqrt((Math.PI * I) / T), 2)} s`);
  });
}
