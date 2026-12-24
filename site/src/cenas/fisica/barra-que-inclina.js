import { br } from '../palco.js';
import { rastro } from '../voo/_comum.js';
import { rad } from './_comum.js';
import { BARRA, D, G, KF, montarBarra, montarHaste } from './_bancada.js';

export const descricao = 'A barra com dois motores vista por trás, presa à haste por um pino que a deixa inclinar. A seta do empuxo inclina junto. Uma parte dela aponta para cima, e a outra empurra de lado.';
export const dica = 'Com 30° e 5,89 N a barra afunda. Procure o empuxo que a segura. Depois tire a haste: a força que ela aguentava vira movimento.';
export const opcoes = { camera: [-2.15, -0.35, 0.95], alvo: [0, 0, 0.72], proporcao: 1.5 };

const TOQUE = 0.15, K = 0.075, LENTA = 2, INICIO = 0.85, PESO = BARRA.massa * G, ESPERA = 0.35;

/** Diferença de empuxo, em N, que inclina a barra até o ângulo em dois toques opostos de 0,15 s. */
export const diferenca = (angulo) => (BARRA.inercia * angulo) / (D * TOQUE ** 2);

export default function (p) {
  const { COR } = p; p.piso(5, 20); const haste = montarHaste(p, 1.4), barra = montarBarra(p), trilha = rastro(p, COR.risco);
  const setas = [1, -1].map((lado) => { const s = p.seta([0, 0, 0], [0, 0, 1], COR.claro, 0.006); barra.grupo.add(s); return { s, y: lado * D }; });
  const total = p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.011), cima = p.linha([], COR.turquesa, 2, { tracejada: true }), lado = p.seta([0, 0, 0], [0, 1, 0], COR.laranja, 0.011), peso = p.seta([0, 0, 0], [0, 0, -1], COR.azul, 0.011);
  const nT = p.rotulo('empuxo', [0, 0, 0], COR.turquesa), nL = p.rotulo('de lado', [0, 0, 0], COR.laranja), nP = p.rotulo('peso', [0, 0, 0], COR.azul); nP.center.set(-0.2, 0.5);
  const outra = { aoMudar: () => p.recomecar() };
  const alvo = p.faixa('Inclinação', { min: -50, max: 50, passo: 1, valor: 30, unidade: '°', ...outra }), T = p.faixa('Empuxo total', { min: 3, max: 10, passo: 0.01, valor: 5.89, unidade: 'N', ...outra });
  let presa = true, y, z, vy, vz, angulo, giro, t;
  const chave = p.botao('Tirar a haste', () => { presa = !presa; haste.visible = presa; chave.textContent = presa ? 'Tirar a haste' : 'Pôr a haste'; p.recomecar(); }, { destaque: true });
  const lz = p.leitura('Aceleração vertical'), ll = p.leitura('De lado');
  const agora = () => { const dif = t < 0 || t > 2 * TOQUE ? 0 : (t < TOQUE ? 1 : -1) * diferenca(rad(alvo.valor)); return { dif, soma: t < 0 ? PESO : T.valor }; };
  p.inicio(() => { y = vy = vz = angulo = giro = 0; z = INICIO; t = -ESPERA; trilha.limpar(); });
  p.fisica(0.001, (h) => {
    h /= LENTA; t += h;
    if (t > 1.5 || Math.abs(y) > 0.5 || z < 0.12 || z > 1.4) { if (t < 50) t = 100; if (t > 100.5) p.recomecar(); return; } // para e mostra o fim
    const { dif, soma } = agora();
    giro += (h * D * dif) / BARRA.inercia; angulo += h * giro; if (t > 2 * TOQUE) { giro = 0; angulo = rad(alvo.valor); }
    vz += h * ((soma * Math.cos(angulo)) / BARRA.massa - G); z += h * vz;
    if (!presa) { vy -= (h * soma * Math.sin(angulo)) / BARRA.massa; y += h * vy; }
  });
  p.quadro((_, dt) => {
    const { dif, soma } = t > 50 ? { dif: 0, soma: T.valor } : agora(), s = Math.sin(angulo), c = Math.cos(angulo);
    barra.grupo.position.set(0, y, z); barra.grupo.rotation.x = angulo; if (t > 0 && !presa) trilha.marcar([0, y, z]);
    setas.forEach(({ s: seta, y: onde }, i) => { const f = (soma + (i ? -dif : dif)) / 2; seta.mover([0, onde, 0.07], [0, onde, 0.07 + 0.05 * f]); barra.helices[i].girar(dt, Math.sqrt(Math.max(0, f) / KF), i ? 1 : -1); });
    const base = [-0.06, y, z], fim = [-0.06, y - K * soma * s, z + K * soma * c]; total.mover(base, fim); nT.position.set(-0.06, fim[1] - 0.02, fim[2] + 0.07);
    cima.pontos([fim, [-0.06, y - K * soma * s, z]]); lado.mover(base, [-0.06, y - K * soma * s, z]); nL.position.set(-0.06, y - K * soma * s - Math.sign(s) * 0.05, z - 0.07); nL.visible = Math.abs(s) > 0.15;
    peso.mover(base, [-0.06, y, z - K * PESO]); nP.position.set(-0.06, y, z - K * PESO + 0.03);
    lz(`${br((soma * c) / BARRA.massa - G, 2)} m/s²`); const lateral = Math.abs(soma * s);
    ll(presa ? `a haste segura ${br(lateral, 2)} N` : `${br(lateral / BARRA.massa, 2)} m/s²`);
  });
}
