import { br } from '../palco.js';
import { montarDrone, rastro } from './_comum.js';
import { VOOS } from './_voos-estimados.js';

export const descricao = 'O drone do projeto, gravado do programa do capítulo, segue uma rota sem ler a velocidade real. O sólido é onde ele está; a bola laranja é onde ele pensa que está.';
export const dica = 'Com rajada de 6 m/s, o drone sai da rota e a bola vai junto: ele sabe que saiu. Depois corte as correções aos 3 s: a bola segue a rota direitinho, e o drone de verdade vai embora.';
export const opcoes = { camera: [1.85, -2.05, 1.75], alvo: [0.5, 0.75, 0.5], proporcao: 1.35 };

const PONTOS = [[0, 0, 0], [1, 0, 0.8], [1, 1, 1], [0.2, 1, 0.65]], CADA = 0.1;
/** Linha do voo gravado no instante t: posição real e estimada em metros, ângulos em radianos. */
export function instante(voo, t) {
  const s = Math.min(voo.linhas.length - 1.001, t / CADA), k = Math.floor(s), f = s - k, m = voo.linhas[k].map((v, i) => (v * (1 - f) + voo.linhas[k + 1][i] * f) / 1000);
  return { real: m.slice(0, 3), estimada: m.slice(3, 6), angulos: m.slice(6) };
}

export default function (p) {
  const { COR } = p;
  const chao = p.piso(3, 12); chao.position.set(0.5, 0.75, -0.03);
  p.linha(PONTOS, COR.apagado, 2, { tracejada: true }); p.rotulo('largada', [0, 0, -0.12]); p.rotulo('chegada', [0.2, 1, 0.5]);
  const drone = montarDrone(p, 0.16), bola = p.bola(0.045, COR.laranja), feito = rastro(p, COR.turquesa, 400, 3), pensado = rastro(p, COR.laranja, 400, 2), engano = p.linha([], COR.claro, 2);
  const vento = p.seta([0.4, 0, 0.9], [0.4, 0.4, 0.9], COR.claro, 0.014), sopro = p.rotulo('rajada', [0.4, 0.2, 1.05]), sem = p.rotulo('sem correção', [0.5, 0.75, 1.5], COR.laranja);
  const chega = p.escolha('Correções dos sensores', [['50', 'A cada 50 ms, como no capítulo'], ['500', 'A cada meio segundo'], ['nunca', 'Cortadas aos 3 s: só a IMU']], { aoMudar: () => p.recomecar() });
  const rajada = p.escolha('Rajada entre 4 e 5 s', [['6', '6 m/s'], ['3', '3 m/s'], ['0', 'Sem vento']], { aoMudar: () => p.recomecar() });
  const lt = p.leitura('Instante'), lr = p.leitura('Fora da rota, RMS e pico'), le = p.leitura('Engano, RMS'), la = p.leitura('Engano agora');
  let voo, t = 0;
  p.inicio(() => {
    t = 0; voo = VOOS[chega.valor][rajada.valor]; feito.limpar(); pensado.limpar();
    lr(`${br(voo.rota, 1)} e ${br(voo.pico, 0)} cm`); le(`${br(voo.estimativa, 1)} cm`);
  });
  p.quadro((_, dt) => {
    const fim = (voo.linhas.length - 1) * CADA; t += Math.max(0, dt); if (t > fim + 1.5) { p.recomecar(); }
    const agora = Math.min(t, fim), s = instante(voo, agora), W = Number(rajada.valor);
    drone.grupo.position.set(...s.real); drone.grupo.rotation.order = 'ZYX'; drone.grupo.rotation.set(...s.angulos); drone.girar(dt);
    bola.position.set(...s.estimada); feito.marcar(s.real, 0.01); pensado.marcar(s.estimada, 0.01); engano.pontos([s.real, s.estimada]);
    const sopra = W > 0 && agora > 4 && agora < 5; sopro.visible = sopra; vento.mover([0.45, s.real[1] - 0.55, s.real[2]], [0.45, s.real[1] - 0.55 + 0.06 * W, s.real[2]]); vento.visible = sopra; sopro.position.set(0.45, s.real[1] - 0.45, s.real[2] + 0.14);
    sem.visible = chega.valor === 'nunca' && agora >= 3;
    lt(`${br(agora, 1)} s`); la(`${br(100 * Math.hypot(...s.real.map((v, i) => v - s.estimada[i])), 1)} cm`);
  });
}
