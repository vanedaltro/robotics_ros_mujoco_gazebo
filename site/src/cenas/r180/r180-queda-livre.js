import { br } from '../palco.js';
import { R180, FISICA } from './modelo.js';
import { carregarR180 } from './cad.js';
import { posar } from './_camera.js';

export const descricao = 'O R180 é solto com os motores desligados e tomba em câmera lenta. A roda corre para o lado contrário ao do tombo, e um rastro marca o caminho do centro de massa.';
export const dica = 'Câmera lenta, 10 vezes. A tentativa acaba em 35°, a definição de queda destes ensaios. Procure o ângulo em que ele demora mais para cair.';
export const opcoes = { camera: [0.12, -0.52, 0.17], alvo: [0, 0, 0.09] };

const FIM = (35 * Math.PI) / 180, LENTO = 10, ESPERA = 0.8; // s parado antes de soltar

export default async function (p) {
  const { COR } = p;
  const cad = await carregarR180(p), modelo = new R180();
  p.piso(1.2, 24);
  p.linha([[0, -0.09, 0.001], [0, 0.09, 0.001]], COR.claro, 2);
  p.rotulo('ponto de partida', [0, -0.1, 0], COR.claro);
  const massa = p.bola(0.0055, COR.laranja), rastro = p.linha([], COR.laranja, 3), recuo = p.seta([0, 0, 0], [0, 0, 0], COR.azul, 0.0016);
  massa.material.depthTest = rastro.material.depthTest = false; massa.renderOrder = rastro.renderOrder = 5;

  let ms, historia;
  const pitch = p.faixa('Soltar com inclinação de', { min: -6, max: 6, passo: 0.1, valor: 3, unidade: '°', aoMudar: () => p.recomecar() });
  p.botao('Soltar de novo', () => p.recomecar(), { destaque: true });
  const tempo = p.leitura('Tempo de queda'), angulo = p.leitura('Inclinação'), roda = p.leitura('A roda andou');

  p.inicio(() => { modelo.zerar(pitch.valor); modelo.ligado = false; ms = 0; historia = []; });
  p.fisica(0.001 * LENTO, () => {
    if (p.tempo < ESPERA || Math.abs(modelo.pitch) >= FIM || ms > 3000) return;
    modelo.passo(); ms++;
  });
  p.quadro(() => {
    posar(cad, modelo);
    const c = [modelo.x + FISICA.l * Math.sin(modelo.phi), 0, 0.03 + FISICA.l * Math.cos(modelo.phi)];
    massa.position.set(...c); historia.push(c); rastro.pontos(historia.length > 400 ? historia.slice(-400) : historia);
    recuo.mover([0, -0.08, 0.004], [modelo.x, -0.08, 0.004]);
    const caiu = Math.abs(modelo.pitch) >= FIM;
    tempo(`${br(ms / 1000, 3)} s${caiu ? '' : '…'}`); angulo(`${br((modelo.pitch * 180) / Math.PI, 1)}°`); roda(`${br(modelo.x * 1000, 1)} mm`);
  });
}
