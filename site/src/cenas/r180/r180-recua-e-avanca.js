import { br } from '../palco.js';
import { R180, EQUILIBRIO } from './modelo.js';
import { carregarR180 } from './cad.js';
import { acompanhar, posar } from './_camera.js';

export const descricao = 'O R180 recebe o pedido de andar para a frente, recua alguns milímetros em câmera lenta, inclina o corpo e só então avança.';
export const dica = 'O começo está 10 vezes mais lento. O traço branco no chão é o ponto de partida, e cada risco da régua vale 5 mm. Aumente a pressa da malha e veja o preço.';
export const opcoes = { camera: [0.12, -0.47, 0.16], alvo: [0, 0, 0.1] };

const GV = 8.835, ZETA = 0.9; // do capítulo: m/s² por rad de inclinação, e amortecimento da malha

export default async function (p) {
  const { COR } = p;
  const cad = await carregarR180(p), seguir = acompanhar(p), modelo = new R180();
  p.linha([[0, -0.1, 0.001], [0, 0.1, 0.001]], COR.claro, 4);
  for (let k = -6; k <= 6; k++) p.linha([[k * 0.005, -0.085, 0.001], [k * 0.005, k % 2 ? -0.09 : -0.095, 0.001]], COR.claro, 1.5);
  const seta = p.seta([0, 0, 0], [0, 0, 0], COR.laranja, 0.002), pedido = p.rotulo('', [0, 0, 0], COR.laranja);
  const prumo = p.linha([], COR.claro, 2, { tracejada: true });

  let desde, partida, recuo; // instante do último pedido, em ms de física
  const pressa = p.faixa('Pressa ω', { min: 0.6, max: 2.4, passo: 0.1, valor: 1, unidade: 'rad/s' });
  const pedir = (v) => { modelo.alvo = v; desde = modelo.k; partida = modelo.x; recuo = 0; };
  const botao = p.botao('', () => { pedir(modelo.alvo ? 0 : 0.15); rotular(); }, { destaque: true });
  const rotular = () => { botao.textContent = modelo.alvo ? 'Parar' : 'Avançar a 0,15 m/s'; };
  const lr = p.leitura('Recuo máximo'), lv = p.leitura('Velocidade'), li = p.leitura('Inclinação φ');

  p.inicio(() => { modelo.zerar((EQUILIBRIO * 180) / Math.PI); seguir.voltar(); pedir(0.15); rotular(); });
  let resto = 0;
  p.quadro((_, dt) => {
    Object.assign(modelo.controle, pressa.valor === 1 ? { Kv: 0.2037, Ki: 0.1132 } : { Kv: (2 * ZETA * pressa.valor) / GV, Ki: pressa.valor ** 2 / GV });
    const lento = modelo.alvo && modelo.k - desde < 350 ? 0.1 : 1;
    for (resto += dt * lento; resto >= 0.001; resto -= 0.001) { modelo.passo(); if (modelo.alvo) recuo = Math.max(recuo, partida - modelo.x); }
    posar(cad, modelo);
    if (Math.abs(modelo.x) > 0.02) seguir(modelo.x, dt);
    const x = modelo.x, comprimento = modelo.alvo * 0.45;
    seta.mover([x, 0, 0.2], [x + comprimento, 0, 0.2]);
    pedido.visible = !!modelo.alvo; pedido.texto(lento < 1 ? 'pedido: para a frente (câmera lenta)' : 'pedido: 0,15 m/s'); pedido.position.set(x + 0.02, 0, 0.217);
    // O prumo no eixo deixa ver para que lado o corpo está inclinado.
    prumo.pontos([[x, -0.075, 0.03], [x, -0.075, 0.17]]);
    lr(`${br(recuo * 1000, 1)} mm`); lv(`${br(modelo.v, 3)} m/s`); li(modelo.caido ? 'caiu' : `${br((modelo.phi * 180) / Math.PI, 2)}°`);
  });
}
