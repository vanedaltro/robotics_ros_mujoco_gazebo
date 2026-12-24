import { br } from '../palco.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'Um servo de aeromodelo com um braço laranja e, atrás dele, o sinal do pino no tempo. Um pulso mais largo gira o braço para um lado; um mais estreito, para o outro. O braço demora para chegar.';
export const dica = 'Mude a largura do pulso e veja o braço ir até lá. Repare na escala: o pulso ocupa um pedacinho dos 20 ms, e o resto é silêncio.';
export const opcoes = { camera: [0.6, -7.4, 2.5], alvo: [0, 0, 1.1], proporcao: 1.35 };

const VELOCIDADE = 60 / 0.12; // graus por segundo, típico de um servo pequeno

export default function (p) {
  const { COR, THREE } = p;
  p.piso(10, 20);
  const x0 = -1.5; // corpo do servo à esquerda, eixo para a frente
  p.caixote(1.5, 0.75, 1.35, COR.azul).position.set(x0 - 0.3, 0.2, 0.675); p.caixote(2.05, 0.75, 0.12, COR.azul).position.set(x0 - 0.3, 0.2, 0.95);
  p.roda(0.26, 0.2, COR.claro).position.set(x0, -0.25, 0.95);
  const braco = p.adicionar(new THREE.Group()); braco.position.set(x0, -0.42, 0.95);
  const haste = p.caixote(0.2, 0.08, 1.15, COR.laranja), furo = p.roda(0.17, 0.1, COR.laranja); haste.position.z = 0.5; braco.add(haste, furo);
  const arco = p.linha([], COR.risco, 2); arco.pontos(Array.from({ length: 31 }, (_, i) => { const a = ((-90 + 6 * i) * Math.PI) / 180; return [x0 + 1.25 * Math.sin(a), -0.42, 0.95 + 1.25 * Math.cos(a)]; }));
  const em = grafico(p, { canto: [0.35, 0, 0.75], largura: 2.5, altura: 1.1, xs: [0, 20], ys: [0, 3.3], nomes: ['20 ms', '3,3 V'], titulo: 0 });
  const sinal = p.linha([], COR.turquesa, 4), ponto = p.bola(0.05, COR.claro), nota = p.rotulo('', [0, 0, 0], COR.turquesa); nota.center.set(0, 0.5);
  const largura = p.faixa('Largura do pulso', { min: 500, max: 2500, passo: 10, valor: 2000, unidade: 'µs' });
  const lp = p.leitura('Pedido'), la = p.leitura('Braço'), lc = p.leitura('Tempo ligado');
  let angulo; p.inicio(() => { angulo = 0; });
  p.quadro((t, dt) => {
    const alvo = ((largura.valor - 1500) / 1000) * 90, ms = largura.valor / 1000;
    angulo += Math.sign(alvo - angulo) * Math.min(Math.abs(alvo - angulo), VELOCIDADE * dt);
    braco.rotation.y = (angulo * Math.PI) / 180;
    sinal.pontos([em(0, 3.3), em(ms, 3.3), em(ms, 0), em(20, 0)]);
    const agora = (t * 6) % 20; ponto.position.set(...em(agora, agora < ms ? 3.3 : 0));
    nota.position.set(...em(ms + 0.9, 2)); nota.texto(`${br(ms, 2)} ms`);
    lp(`${br(alvo, 0)}°`); la(`${br(angulo, 0)}°`); lc(`${br((100 * ms) / 20, 1)}%`);
  });
}
