import { br } from '../palco.js';
import { FASES, G, corFase, montarMotor } from './_motor.js';

export const descricao = 'Um motor sem escovas visto de cima. Três bobinas somam um campo que gira, e o ímã do rotor corre atrás dele, atrasado quando há carga.';
export const dica = 'Pare o campo: o ímã trava. Faça-o girar e aumente a carga aos poucos. Perto de 90° de atraso, o ímã solta.';
export const opcoes = { camera: [0, -2.9, 4.2], alvo: [0, -0.05, 0], proporcao: 1.45 };

// Unidades relativas: torque máximo 1. J e atritos escolhidos para dar tempo de ver o atraso.
const J = 0.03, ARRASTO = 0.16, H = 0.002, LIMITE = 1;

export default function (p) {
  const { COR } = p, motor = montarMotor(p), cores = corFase(COR);
  const parcelas = cores.map((c) => p.seta([0, 0, 0.3], [1, 0, 0.3], c, 0.022)), campo = p.seta([0, 0, 0.36], [1, 0, 0.36], COR.turquesa, 0.045), ima = p.seta([0, 0, 0.42], [1, 0, 0.42], COR.laranja, 0.04);
  const nc = p.rotulo('campo', [0, 0, 0], COR.turquesa), ni = p.rotulo('ímã', [0, 0, 0], COR.laranja);
  const f = p.faixa('Voltas do campo por segundo', { min: 0, max: 2, passo: 0.05, valor: 0.3 }), carga = p.faixa('Carga, em % do torque máximo', { min: 0, max: 120, passo: 5, valor: 30, unidade: '%' });
  const la = p.leitura('Atraso do ímã'), lt = p.leitura('Torque do motor'), lv = p.leitura('Situação');
  let fi, a, w, girando, solto;
  p.inicio(() => { fi = 40 * G; a = 0; w = girando = 0; solto = false; });
  p.fisica(H, () => {
    // O campo acelera devagar, como faz um driver de verdade ao partir.
    girando += Math.max(-0.4 * H, Math.min(0.4 * H, f.valor - girando)); const wc = 2 * Math.PI * girando; fi += wc * H;
    const motorT = Math.sin(fi - a) - ARRASTO * (w - wc), c = (carga.valor / 100) * LIMITE;
    // A carga é um freio: segura o eixo parado e se opõe ao giro.
    if (Math.abs(w) < 0.02 && Math.abs(motorT) <= c) w = 0; else w += (H * (motorT - c * Math.sign(Math.abs(w) < 0.02 ? motorT : w))) / J;
    a += w * H; if (Math.abs(fi - a) > Math.PI) { solto = true; const k = Math.round((fi - a) / (2 * Math.PI)); a += 2 * Math.PI * k; }
    if (Math.abs(fi - a) < 60 * G && Math.abs(w - wc) < 0.3) solto = false;
  });
  p.quadro(() => {
    const i = FASES.map((q) => Math.cos(fi - q)), atraso = (fi - a) / G; motor.mostrar(a, i);
    parcelas.forEach((s, k) => s.mover([0, 0, 0.3], [0.8 * i[k] * Math.cos(FASES[k]), 0.8 * i[k] * Math.sin(FASES[k]), 0.3]));
    campo.mover([0, 0, 0.36], [1.2 * Math.cos(fi), 1.2 * Math.sin(fi), 0.36]); ima.mover([0, 0, 0.42], [0.85 * Math.cos(a), 0.85 * Math.sin(a), 0.42]);
    nc.position.set(1.38 * Math.cos(fi), 1.38 * Math.sin(fi), 0.4); ni.position.set(1.02 * Math.cos(a), 1.02 * Math.sin(a), 0.5); ni.visible = Math.abs(atraso) > 14;
    la(`${br(atraso, 0)}°`); lt(`${br(100 * Math.sin(fi - a), 0)}% do máximo`); lv(solto ? 'perdeu o passo' : girando < 0.01 ? 'travado no campo' : 'acompanhando');
  });
}
