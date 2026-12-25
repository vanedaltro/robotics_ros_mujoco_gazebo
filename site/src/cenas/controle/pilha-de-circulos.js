import { br } from '../palco.js';

export const descricao = 'Círculos pendurados um na ponta do outro, cada um girando mais rápido que o anterior. A altura da última ponta desenha uma curva, que se aproxima de uma onda quadrada.';
export const dica = 'Comece com um círculo: sai um seno. Vá somando e veja o patamar aparecer. A orelha perto do pulo afina, mas não some.';
export const opcoes = { plano: true, altura: 3.9, alvo: [0.25, 0, 0], proporcao: 1.9 };

const CX = -1.75, X0 = 0.1, LARG = 3.4, VOLTAS = 1.6, W = 1.1, PASSOS = 420; // rad/s na tela
const onda = (n, a) => { let s = 0; for (let k = 0; k < n; k++) s += Math.sin((2 * k + 1) * a) / (2 * k + 1); return (4 / Math.PI) * s; };

export default function (p) {
  const { COR } = p, MAX = 15;
  const aros = Array.from({ length: MAX }, () => p.linha([], COR.risco, 1.5)), braco = p.linha([], COR.claro, 2.5), traco = p.linha([], COR.turquesa, 3.5);
  const ideal = p.linha([], COR.laranja, 1.5, { tracejada: true }), fio = p.linha([], COR.apagado, 1.5), ponta = p.bola(0.055, COR.turquesa);
  p.linha([[X0, 0, -1.5], [X0, 0, 1.5]], COR.risco, 1.5); p.rotulo('a forma pedida', [X0 + LARG * 0.8, 0, 1.5], COR.laranja);
  const n = p.faixa('Círculos', { min: 1, max: MAX, passo: 1, valor: 3 });
  const lp = p.leitura('No meio do patamar'), lo = p.leitura('Ponto mais alto');
  let a = 0;
  p.inicio(() => { a = 0; });
  p.quadro((_, dt) => {
    a += W * dt;
    const pontos = [[CX, 0, 0]];
    aros.forEach((aro, k) => {
      if (k >= n.valor) { aro.pontos([]); return; }
      const m = 2 * k + 1, r = 4 / Math.PI / m, [x, , z] = pontos.at(-1);
      aro.pontos(Array.from({ length: 49 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 24), 0.05, z + r * Math.sin((i * Math.PI) / 24)]));
      pontos.push([x + r * Math.cos(m * a), 0, z + r * Math.sin(m * a)]);
    });
    braco.pontos(pontos); const fim = pontos.at(-1); ponta.position.set(...fim); fio.pontos([fim, [X0, 0, fim[2]]]);
    const fase = (i) => a - (i / PASSOS) * VOLTAS * 2 * Math.PI, x = (i) => X0 + (LARG * i) / PASSOS;
    traco.pontos(Array.from({ length: PASSOS + 1 }, (_, i) => [x(i), 0, onda(n.valor, fase(i))]));
    ideal.pontos(Array.from({ length: PASSOS + 1 }, (_, i) => [x(i), 0.05, Math.sign(Math.sin(fase(i))) || 1]));
    let alto = 0; for (let i = 1; i < 600; i++) alto = Math.max(alto, onda(n.valor, (i * Math.PI) / 600));
    lp(br(onda(n.valor, Math.PI / 2), 2)); lo(br(alto, 2));
  });
}
