import { br } from '../palco.js';
import { CANTOS, raio } from './_comum.js';

export const descricao = 'Uma câmera em um mastro olha para a mesa, inclinada 45 graus. O raio de um pixel desce até a mesa. Um copo no caminho mostra o erro de tratar a tampa como se estivesse na mesa.';
export const dica = 'O raio toca a tampa do copo e continua até a mesa, no ponto laranja. É ali que a garra iria, se você esquecesse a altura. Zere a altura e os dois pontos se juntam.';
export const opcoes = { camera: [0.75, -1.5, 0.75], alvo: [0.5, 0, 0.22] };
export const estatica = true;

const H = 0.6, c = Math.SQRT1_2, s = Math.SQRT1_2; // 60 cm de altura, 45° para baixo
const paraBase = ([X, Y, Z]) => [-s * Y + c * Z, -X, -c * Y - s * Z];
/** Onde o raio do pixel cruza o plano z = altura, na base do robô (x para a frente, y para a esquerda). */
export function paraMesa(u, v, altura = 0) {
  const r = paraBase(raio(u, v)), k = (altura - H) / r[2];
  return [k * r[0], k * r[1], altura];
}
/** Distância na mesa entre dois pixels vizinhos da mesma coluna, em milímetros. */
export const milimetros = (u, v) => { const a = paraMesa(u, v - 0.5), b = paraMesa(u, v + 0.5); return 1000 * Math.hypot(a[0] - b[0], a[1] - b[1]); };

export default function (p) {
  const { COR, THREE } = p;
  p.piso(3.4, 34);
  const mastro = p.malha(new THREE.CylinderGeometry(0.015, 0.02, H, 16), COR.apagado); mastro.rotation.x = Math.PI / 2; mastro.position.set(-0.05, 0, H / 2);
  const corpo = p.caixote(0.09, 0.08, 0.06, COR.claro); corpo.position.set(-0.03, 0, H + 0.03); corpo.rotation.y = Math.PI / 4;
  p.seta([0, 0, 0], [0.22, 0, 0], COR.vermelho, 0.007); p.rotulo('x', [0.27, 0, 0], COR.vermelho); p.seta([0, 0, 0], [0, 0.22, 0], COR.turquesa, 0.007); p.rotulo('y', [0, 0.27, 0], COR.turquesa);

  const chao = CANTOS.map(([u, v]) => paraMesa(u, v, 0.002)); p.linha(chao, COR.claro, 2);
  chao.slice(0, 4).forEach((q) => p.linha([[0, 0, H], q], COR.risco, 1)); p.rotulo('o que a câmera vê', [0.95, -0.2, 0], COR.apagado);
  const antes = p.linha([], COR.amarelo, 3), depois = p.linha([], COR.laranja, 2.5);
  const copo = p.malha(new THREE.CylinderGeometry(0.035, 0.03, 1, 32), COR.turquesa, { transparent: true, opacity: 0.75 }); copo.rotation.x = Math.PI / 2;
  const certo = p.bola(0.014, COR.amarelo), errado = p.bola(0.016, COR.laranja), nErrado = p.rotulo('achou aqui', [0, 0, 0], COR.laranja);

  const cu = p.faixa('Coluna u', { min: 0, max: 640, passo: 1, valor: 320, unidade: 'px', aoMudar: atualizar });
  const cv = p.faixa('Linha v', { min: 0, max: 480, passo: 1, valor: 214, unidade: 'px', aoMudar: atualizar });
  const alt = p.faixa('Altura do copo', { min: 0, max: 10, passo: 0.5, valor: 5, unidade: 'cm', aoMudar: atualizar });
  const lc = p.leitura('Tampa de verdade'), le = p.leitura('Tratando como mesa'), lp = p.leitura('Um pixel na mesa');

  function atualizar() {
    const h = alt.valor / 100, a = paraMesa(cu.valor, cv.valor, h), b = paraMesa(cu.valor, cv.valor), cm = (q) => `x ${br(100 * q[0], 1)} · y ${br(100 * q[1], 1)} cm`;
    antes.pontos([[0, 0, H], a]); depois.pontos(h > 0 ? [a, b] : []);
    copo.visible = h > 0; copo.scale.y = Math.max(h, 1e-3); copo.position.set(a[0], a[1], h / 2);
    certo.position.set(...a); errado.position.set(...b); nErrado.position.set(b[0] + 0.04, b[1], -0.07);
    errado.visible = nErrado.visible = h > 0;
    lc(cm(a)); le(cm(b)); lp(`${br(milimetros(cu.valor, cv.valor), 1)} mm`);
    p.desenhar();
  }
  atualizar();
}
