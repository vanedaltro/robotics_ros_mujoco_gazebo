import { br } from '../palco.js';
import { R180, EQUILIBRIO } from './modelo.js';
import { carregarR180 } from './cad.js';
import { posar } from './_camera.js';
import { lqr } from './_lqr.js';
import { grafico } from '../estimacao/_comum.js';

export const descricao = 'O R180 vai até uma marca a 10 centímetros e volta. O leitor diz que desvio aceita em posição, inclinação e torque, e o LQR recalcula os quatro ganhos na hora.';
export const dica = 'Você não mexe em ganho: mexe no que incomoda. Aperte a posição para 3 cm: o recuo triplica e o pico pedido passa dos 25 mN·m que o motor tem.';
export const opcoes = { camera: [0.08, -0.6, 0.2], alvo: [0.05, 0, 0.1] };

const IDA = 0.1, ESPERA = 4; // m e s em cada ponta

export default async function (p) {
  const { COR } = p;
  const cad = await carregarR180(p);
  p.piso(1.6, 32);
  for (const x of [0, IDA]) p.linha([[x, -0.09, 0.001], [x, 0.09, 0.001]], COR.laranja, 3);
  p.rotulo('0', [0, -0.1, 0], COR.laranja); p.rotulo('10 cm', [IDA, -0.1, 0], COR.laranja);
  const ponto = grafico(p, { origem: [-0.06, 0.1, 0.2], largura: 0.26, altura: 0.055, t: [0, 2 * ESPERA], v: [-0.02, 0.12], marcas: [0, 0.1], unidade: ' m', titulo: 'posição do eixo' });
  const curva = p.linha([], COR.turquesa, 3);
  p.linha([[0, 0], [0, IDA], [ESPERA, IDA], [ESPERA, 0], [2 * ESPERA, 0]].map(([t, x]) => ponto(t, x)), COR.laranja, 1.5);

  let K, pico, recuo, historia;
  const modelo = new R180({ lei: (r) => {
    const u = -(K[0] * (r.x - r.alvo) + K[1] * r.v + K[2] * r.phi + K[3] * r.w);
    pico = Math.max(pico, Math.abs(u));
    return u;
  } });
  const dx = p.faixa('Aceito de posição', { min: 1, max: 30, passo: 1, valor: 10, unidade: 'cm', aoMudar: calcular });
  const dphi = p.faixa('Aceito de inclinação', { min: 1, max: 10, passo: 0.5, valor: 3, unidade: '°', aoMudar: calcular });
  const du = p.faixa('Aceito de torque', { min: 3, max: 50, passo: 0.5, valor: 12.5, unidade: 'mN·m', aoMudar: calcular });
  const lk = p.leitura('Ganhos K₁, K₂, K₃, K₄'), lp = p.leitura('Torque de pico pedido'), lr = p.leitura('Recuo antes de avançar');

  function calcular() {
    K = lqr([dx.valor / 100, 0.2, (dphi.valor * Math.PI) / 180, 1], du.valor / 1000);
    lk(K.map((v) => br(v, 3)).join('  ')); pico = recuo = 0;
    p.recomecar();
  }
  p.inicio(() => { if (K) { modelo.zerar((EQUILIBRIO * 180) / Math.PI); historia = []; pico = recuo = 0; } });
  calcular();
  p.fisica(0.001, () => {
    const t = (modelo.k / 1000) % (2 * ESPERA);
    if (modelo.k % (2000 * ESPERA) === 0) historia = [];
    modelo.alvo = t < ESPERA ? IDA : 0;
    modelo.passo();
    if (modelo.k < 1000 * ESPERA) recuo = Math.max(recuo, -modelo.x);
    if (modelo.k % 20 === 0) historia.push(ponto(t, modelo.x));
  });
  p.quadro(() => {
    posar(cad, modelo); curva.pontos(historia);
    lp(modelo.caido ? 'caiu' : `${br(pico * 1000, 1)} mN·m`); lr(`${br(recuo * 1000, 1)} mm`);
  });
}
