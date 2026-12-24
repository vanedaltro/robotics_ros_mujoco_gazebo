import { br } from '../palco.js';
import { amostrar, vidro } from './_comum.js';

export const descricao = 'Um terreno plano no centro, curvado para cima ou para baixo em cada direção. Uma bolinha solta perto do centro volta, ou foge.';
export const dica = 'Deixe uma curvatura positiva e a outra negativa: por um lado a bolinha volta, pelo outro ela foge. É a sela. Zere uma das duas e o teste não decide.';
export const opcoes = { camera: [2.1, -3.4, 2.4], alvo: [0, 0, 0], proporcao: 1.2 };

const N = 32, G = 9.81, FREIO = 2.5; // m/s², 1/s

export default function (p) {
  const { THREE, COR } = p;
  const chapa = p.malha(new THREE.PlaneGeometry(2, 2, N, N), COR.risco, { ...vidro(0.55) });
  const cx = p.linha([], COR.turquesa, 5), cy = p.linha([], COR.laranja, 5), bolinha = p.bola(0.07, COR.claro);
  const nx = p.rotulo('corte em x', [0, 0, 0], COR.turquesa), ny = p.rotulo('corte em y', [0, 0, 0], COR.laranja);

  let x, y, vx, vy, feito;
  const soltar = () => { x = 0.5; y = 0.2; vx = vy = 0; };
  const muda = { min: -2, max: 2, passo: 0.1, aoMudar: () => { feito = false; soltar(); } };
  const a = p.faixa('Curvatura em x', { ...muda, valor: 1 }), b = p.faixa('Curvatura em y', { ...muda, valor: -1 });
  p.botao('Soltar a bolinha', soltar, { destaque: true });
  const veredito = p.leitura('O que é o ponto'), onde = p.leitura('A bolinha');
  const f = (u, v) => (a.valor * u * u + b.valor * v * v) / 2;
  p.inicio(soltar);

  const fora = () => Math.max(Math.abs(x), Math.abs(y)) >= 1;
  p.fisica(0.002, (h) => {
    if (fora()) return;
    h /= 2; // câmera lenta
    vx += h * (-G * a.valor * x - FREIO * vx); vy += h * (-G * b.valor * y - FREIO * vy); x += h * vx; y += h * vy;
  });
  p.quadro(() => {
    if (!feito) {
      feito = true;
      const q = chapa.geometry.attributes.position;
      for (let i = 0; i < q.count; i++) q.setZ(i, f(q.getX(i), q.getY(i)));
      q.needsUpdate = true; chapa.geometry.computeVertexNormals();
      cx.pontos(amostrar(-1, 1, 40, (u) => [u, 0, f(u, 0) + 0.01])); cy.pontos(amostrar(-1, 1, 40, (u) => [0, u, f(0, u) + 0.01]));
      nx.position.set(1.15, 0, f(1, 0) + 0.12); ny.position.set(0, -1.15, f(0, 1) + 0.12);
      const [A, B] = [a.valor, b.valor];
      veredito(A * B < 0 ? 'sela' : A * B === 0 ? 'o teste não decide' : A > 0 ? 'mínimo (fundo)' : 'máximo (topo)');
    }
    bolinha.position.set(x, y, f(x, y) + 0.08); bolinha.material.color.set(fora() ? COR.vermelho : COR.claro);
    onde(fora() ? 'foi embora' : `a ${br(Math.hypot(x, y) * 100, 0)} cm do centro`);
  });
}
