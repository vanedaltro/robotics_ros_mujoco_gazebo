import { br } from '../palco.js';
import { grafico } from '../fisica/_comum.js';
import { amostrar, varrer } from './_comum.js';

export const descricao = 'Uma bola sobe e desce ao lado de três gráficos no mesmo relógio: altura, velocidade e aceleração. Um cursor atravessa os três, e a reta que encosta no gráfico da altura tem a inclinação que aparece no da velocidade.';
export const dica = 'Pare o tempo em 0,8 s: a tangente deita, a velocidade é zero e a aceleração continua em −10. Compare 0,4 s com 1,2 s: mesma altura, inclinações contrárias.';
export const opcoes = { plano: true, altura: 6.2, alvo: [0, 0, 0] };

const FIM = 1.6, alt = (t) => 8 * t - 5 * t * t, vel = (t) => 8 - 10 * t;
const CHAO = -2.5, ESC = 1.35; // unidades de cena por metro na bola

export default function (p) {
  const { COR } = p;
  p.linha([[-4.6, 0, CHAO], [-2.7, 0, CHAO]], COR.apagado, 2);
  const bola = p.bola(0.2, COR.claro), sV = p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.05), sA = p.seta([0, 0, 0], [0, 0, 1], COR.laranja, 0.05);
  const nV = p.rotulo('velocidade', [0, 0, 0], COR.turquesa), nA = p.rotulo('aceleração', [0, 0, 0], COR.laranja);
  nV.center.x = nA.center.x = 0;

  const g = { titulo: 0, largura: 5.6, xs: [0, 1.7] };
  const H = grafico(p, { ...g, canto: [-1.4, 0, 0.95], altura: 1.7, ys: [0, 3.6], nomes: ['', 'altura (m)'] });
  const V = grafico(p, { ...g, canto: [-1.4, 0, -1.25], altura: 1.55, ys: [-9, 9], nomes: ['', 'velocidade (m/s)'] });
  const A = grafico(p, { ...g, canto: [-1.4, 0, -2.75], altura: 0.95, ys: [-12, 4], nomes: ['', 'aceleração (m/s²)'] });
  p.linha(amostrar(0, FIM, 60, (t) => H(t, alt(t))), COR.claro, 3);
  p.linha([V(0, 8), V(FIM, -8)], COR.turquesa, 3); p.linha([A(0, -10), A(FIM, -10)], COR.laranja, 3);
  for (const t of [0.4, 0.8, 1.2, 1.6]) p.rotulo(`${br(t, 1)} s`, [H(t, 0)[0], 0, -2.95]);
  const cursor = p.linha([], COR.apagado, 1.5), tangente = p.linha([], COR.turquesa, 4);
  const pH = p.bola(0.08, COR.claro), pV = p.bola(0.09, COR.turquesa), pA = p.bola(0.09, COR.laranja);

  const vai = varrer(p, FIM, 0.3);
  const tempo = vai.em(p.faixa('Tempo', { min: 0, max: FIM, passo: 0.01, valor: 0, unidade: 's', aoMudar: vai.parar }));
  p.botao('Ir ao ponto mais alto', () => { vai.parar(); tempo.definir(0.8); });
  const lerH = p.leitura('Altura'), lerV = p.leitura('Velocidade = inclinação'), lerA = p.leitura('Aceleração');

  p.quadro(() => {
    const t = tempo.valor, h = alt(t), v = vel(t), z = CHAO + 0.2 + h * ESC;
    bola.position.set(-4.05, 0, z); sV.mover([-3.7, 0, z], [-3.7, 0, z + v * 0.13]); sA.mover([-4.4, 0, z], [-4.4, 0, z - 0.95]);
    nV.position.set(-3.5, 0, z + (v > 0 ? 0.95 : -0.75)); nV.visible = Math.abs(v) > 0.5; nA.position.set(-4.85, 0, z + 0.42);
    // A tangente é desenhada em 0,24 s para cada lado, na escala do gráfico.
    const liga = (d) => { const [x] = H(0, 0), [x1] = H(1, 0), z0 = H(0, 0)[2], z1 = H(0, 1)[2]; return [x + (t + d) * (x1 - x), -0.1, z0 + (h + v * d) * (z1 - z0)]; };
    tangente.pontos([liga(-0.24), liga(0.24)]);
    pH.position.set(...H(t, h)); pV.position.set(...V(t, v)); pA.position.set(...A(t, -10));
    cursor.pontos([[H(t, 0)[0], 0.1, -2.75], [H(t, 0)[0], 0.1, 2.75]]);
    lerH(`${br(h, 2)} m`); lerV(`${br(v, 1)} m/s`); lerA('−10,0 m/s²');
  });
}
