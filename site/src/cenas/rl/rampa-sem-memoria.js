import { br, limitar } from '../palco.js';
import { R180, EQUILIBRIO } from '../r180/modelo.js';
import { carregarR180 } from '../r180/cad.js';
import { lqr } from '../r180/_lqr.js';
import { rad, graus } from '../estimacao/_comum.js';

export const descricao = 'O R180 tenta ficar parado sobre uma marca numa rampa. Com o LQR sozinho ele para abaixo dela, uns 11 milímetros por grau. Com uma integral, volta para a marca.';
export const dica = 'O robô deveria ficar em cima do traço laranja. Aumente a rampa e veja quanto ele desce. Depois ligue a memória e espere: ela paga o torque sem precisar do erro.';
export const opcoes = { camera: [0.05, -0.62, 0.16], alvo: [-0.05, 0, 0.075] };

export const K = lqr([0.1, 0.2, rad(3), 1], 0.0125);
/** LQR com ou sem a soma do erro de posição. */
export function controle(memoria) {
  return (r) => {
    r.divida = memoria() ? limitar((r.divida ?? 0) + r.x * 0.004, -0.6, 0.6) : 0;
    return -(K[0] * (r.x + 0.5 * r.divida) + K[1] * r.v + K[2] * r.phi + K[3] * r.w);
  };
}

export default async function (p) {
  const { COR } = p;
  let memoria = false;
  const { robo, corpo, rodas } = await carregarR180(p), modelo = new R180({ lei: controle(() => memoria) });
  // Tudo que está no piso gira junto com a rampa, em torno da marca.
  const mundo = p.adicionar(new p.THREE.Group()), chapa = p.caixote(1.1, 0.34, 0.012, COR.risco); chapa.position.z = -0.0065;
  const marca = p.linha([[0, -0.15, 0.001], [0, 0.15, 0.001]], COR.laranja, 5), nomeMarca = p.rotulo('marca', [0, -0.17, 0.01], COR.laranja);
  const regua = Array.from({ length: 21 }, (_, k) => p.linha([[(k - 15) * 0.02, -0.14, 0.001], [(k - 15) * 0.02, k % 5 ? -0.125 : -0.11, 0.001]], COR.claro, 1.5));
  const erro = p.seta([0, 0, 0], [0, 0, 0], COR.vermelho, 0.0022);
  mundo.add(chapa, marca, nomeMarca, erro, robo, ...regua);

  const rampa = p.faixa('Inclinação da rampa', { min: 0, max: 15, passo: 0.5, valor: 10, unidade: '°' });
  const botao = p.botao('', () => { memoria = !memoria; rotular(); }, { destaque: true });
  const rotular = () => { botao.textContent = memoria ? 'Desligar a memória' : 'Ligar a memória (integral)'; };
  const le = p.leitura('Fora da marca'), li = p.leitura('Corpo inclinado'), lt = p.leitura('Torque por roda');

  p.inicio(() => { modelo.zerar(graus(EQUILIBRIO)); modelo.divida = 0; rotular(); });
  p.fisica(0.001, () => { modelo.rampa = rad(rampa.valor); modelo.passo(); });
  p.quadro(() => {
    mundo.rotation.y = -modelo.rampa;
    robo.position.x = modelo.x;
    corpo.rotation.y = modelo.pitch + modelo.rampa; // o pitch é medido da vertical, não do piso
    rodas.forEach((roda) => { roda.rotation.y = modelo.giro; });
    erro.mover([0, -0.09, 0.006], [modelo.x, -0.09, 0.006]);
    le(`${br(modelo.x * 1000, 0)} mm`); li(`${br(graus(modelo.phi), 1)}°`); lt(`${br(modelo.torque * 1000, 1)} mN·m`);
  });
}
