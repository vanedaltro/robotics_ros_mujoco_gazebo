import { br } from '../palco.js';
import { carregarR180 } from '../r180/cad.js';
import { GANHOS, R180 } from '../r180/modelo.js';
import { acompanhar, posar } from '../r180/_camera.js';
import { passaBaixa, rejeita } from './_filtros.js';

export const descricao = 'O R180 em pé com um giroscópio que treme. Atrás dele, o gráfico do torque nos últimos 0,4 s. Trocar o filtro muda o tremor do torque e o balanço do corpo.';
export const dica = 'Troque o filtro e compare. O de 10 Hz faz o robô balançar. No rejeita-faixa, mude a rotação do motor e depois deixe a mira seguir.';
export const opcoes = { camera: [0.16, -0.52, 0.19], alvo: [0, 0, 0.13], proporcao: 1.45 };

const FILTROS = [['nenhum', () => ({ passo: (x) => x })], ['passa-baixa 20 Hz', () => passaBaixa(20)], ['passa-baixa 10 Hz', () => passaBaixa(10)], ['rejeita-faixa', () => rejeita(47)]];
const JANELA = 400, LARG = 0.34, Z0 = 0.235, ALT = 0.05; // ms, m, m, m para 25 mN·m
const desvio = (v) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); };

export default async function (p) {
  const { COR, THREE } = p, cad = await carregarR180(p), modelo = new R180(), seguir = acompanhar(p, { tamanho: 2, divisoes: 40 });
  const quadro = p.adicionar(new THREE.Group()), traco = p.linha([], COR.turquesa, 2.5), nome = p.rotulo('torque nas rodas', [-0.09, 0.15, Z0 + 0.062], COR.turquesa);
  for (const v of [-1, 0, 1]) quadro.add(p.linha([[-LARG / 2, 0.15, Z0 + v * ALT], [LARG / 2, 0.15, Z0 + v * ALT]], v ? COR.laranja : COR.risco, 1.5));
  quadro.add(traco, nome, p.rotulo('limite', [LARG / 2 - 0.02, 0.15, Z0 + ALT + 0.012], COR.laranja));
  let qual = 0, segue = false, filtro, giro, fase, torques, angulos;
  const novo = () => { filtro = FILTROS[qual][1](); if (qual === 3 && segue) filtro.mira(hz.valor); };
  const bf = p.botao('Trocar o filtro', () => { qual = (qual + 1) % FILTROS.length; p.recomecar(); }, { destaque: true });
  const hz = p.faixa('Rotação do motor', { min: 35, max: 70, passo: 1, valor: 47, unidade: 'voltas/s', aoMudar: () => { if (segue && qual === 3) filtro.mira(hz.valor); } });
  const bs = p.botao('A mira segue o motor', () => { segue = !segue; bs.textContent = segue ? 'Prender a mira em 47 Hz' : 'A mira segue o motor'; if (qual === 3) filtro.mira(segue ? hz.valor : 47); });
  const lf = p.leitura('Filtro'), lt = p.leitura('O torque treme'), lb = p.leitura('O corpo balança');
  modelo.lei = (m) => GANHOS.Kp * (m.phi - m.referencia) + GANHOS.Kd * giro;
  p.inicio(() => { modelo.zerar(2.4); novo(); giro = fase = 0; torques = []; angulos = []; seguir.voltar(); bf.title = FILTROS[qual][0]; });
  p.fisica(0.001, () => {
    fase += 2 * Math.PI * hz.valor * 0.001; giro = filtro.passo(modelo.w + Math.sin(fase)); modelo.passo();
    torques.push(1000 * modelo.torque); angulos.push(modelo.pitch); if (torques.length > JANELA) { torques.shift(); angulos.shift(); }
  });
  p.quadro((_, dt) => {
    posar(cad, modelo); seguir(modelo.x, dt); quadro.position.x = modelo.x;
    const pontos = []; for (let i = 0; i < torques.length; i += 2) pontos.push([-LARG / 2 + (LARG * i) / JANELA, 0.149, Z0 + (ALT * torques[i]) / 25]); traco.pontos(pontos);
    lf(FILTROS[qual][0]); if (torques.length) { lt(modelo.caido ? 'caiu' : `${br(desvio(torques), 1)} mN·m`); lb(modelo.caido ? 'caiu' : `${br((desvio(angulos) * 180) / Math.PI, 1)}°`); }
  });
}
