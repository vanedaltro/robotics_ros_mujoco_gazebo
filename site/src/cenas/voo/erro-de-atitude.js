import { br } from '../palco.js';
import { GRAU, montarDrone } from './_comum.js';

export const descricao = 'Um drone solto de cabeça para baixo, ou quase, volta ao nivelado. Uma seta mostra o vetor de correção, que some perto de 180 graus.';
export const dica = 'A seta laranja é a correção e_R. Solte a 150° e depois a 179,9°: mais longe do alvo, a seta fica menor. Diminua o amortecimento e ele passa do ponto.';
export const opcoes = { camera: [1.5, -1.8, 0.9], alvo: [0, 0, 0.1] };

const J = 0.12, KR = 3, H = 0.005; // inércia em x (kg·m²), mola (N·m/rad) e passo (s)

/** O giro é todo em torno de x: a lei do capítulo vira τ = −k_R sen θ − k_ω ω. */
export function passo([angulo, giro], kw) {
  const novo = giro + (H * (-KR * Math.sin(angulo) - kw * giro)) / J;
  return [angulo + H * novo, novo];
}

export default function (p) {
  const { COR } = p;
  const drone = montarDrone(p, 0.34), correcao = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.018), nome = p.rotulo('correção', [0, 0, 0], COR.laranja);
  const teto = p.seta([0, 0, 0], [0, 0, 0.6], COR.turquesa, 0.014); drone.grupo.add(teto);
  p.linha([[0, 0, 0], [0, 0, 0.75]], COR.claro, 2, { tracejada: true }); p.rotulo('alvo', [0, 0, 0.82]);
  const arco = p.linha([], COR.apagado, 2);
  const inicial = p.faixa('Ângulo inicial', { min: 0.9, max: 179.9, passo: 1, valor: 149.9, casas: 1, unidade: '°', aoMudar: () => p.recomecar() });
  const amortecer = p.faixa('Amortecimento', { min: 0.2, max: 2, passo: 0.1, valor: 1.2, unidade: 'N·m·s', aoMudar: () => p.recomecar() });
  const tempo = p.leitura('Tempo'), angulo = p.leitura('Ângulo'), medidas = p.leitura('|e_R| e Ψ');
  let x, t;

  p.inicio(() => { x = [inicial.valor * GRAU, 0]; t = 0; });
  p.fisica(H, (h) => { if (t < 6) { x = passo(x, amortecer.valor); t += h; } });
  p.quadro((_, dt) => {
    const [a] = x, seno = Math.sin(a);
    drone.grupo.rotation.x = a; drone.girar(dt);
    correcao.mover([0, 0, 0], [-0.75 * seno, 0, 0]);
    nome.visible = Math.abs(seno) > 0.12; nome.position.set(-0.75 * seno - 0.1 * Math.sign(seno), 0, 0.06);
    arco.pontos(Array.from({ length: 41 }, (_, i) => [0, -0.45 * Math.sin((a * i) / 40), 0.45 * Math.cos((a * i) / 40)]));
    tempo(`${br(t, 1)} s`); angulo(`${br(a / GRAU, 1)}°`); medidas(`${br(Math.abs(seno), 3)} e ${br(1 - Math.cos(a), 3)}`);
  });
}
