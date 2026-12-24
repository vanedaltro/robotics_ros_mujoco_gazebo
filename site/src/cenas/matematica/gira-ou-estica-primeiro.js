import { br, limitar } from '../palco.js';
import { rad } from './_comum.js';

export const descricao = 'O mesmo quadrado em dois planos. À esquerda ele gira e depois é esticado três vezes na vertical. À direita é esticado e depois gira. As duas ordens terminam em lugares diferentes.';
export const dica = 'Leve a etapa de 0 a 2 e acompanhe o ponto laranja. Depois diminua o ângulo: com 0° a ordem não faz diferença, porque não há giro nenhum.';
export const opcoes = { plano: true, altura: 8.6, alvo: [0, 0, 2.9] };
export const estatica = true;

const QUADRO = [[1, 0], [2, 0], [2, 1], [1, 1], [1, 0]];

export default function (p) {
  const { COR } = p;
  const montar = (cx, titulo, cor) => {
    p.linha([[cx - 3.1, 0.3, 0], [cx + 2.6, 0.3, 0]], COR.apagado, 1.5); p.linha([[cx, 0.3, -0.6], [cx, 0.3, 6.3]], COR.apagado, 1.5);
    for (let z = 2; z <= 6; z += 2) p.rotulo(String(z), [cx + 0.25, 0, z - 0.05]);
    p.rotulo(titulo, [cx - 0.2, 0, 6.75], cor);
    p.linha(QUADRO.map(([x, z]) => [cx + x, 0.2, z]), COR.risco, 2);
    return { cx, forma: p.linha([], cor, 4), ponto: p.bola(0.13, COR.laranja) };
  };
  const E = montar(-3.5, 'gira, depois estica', COR.turquesa), D = montar(4, 'estica, depois gira', COR.azul);
  const k = p.faixa('Etapa', { min: 0, max: 2, passo: 0.02, valor: 2, aoMudar: atualizar }), ang = p.faixa('Ângulo', { min: 0, max: 90, passo: 1, valor: 90, unidade: '°', aoMudar: atualizar });
  const lerE = p.leitura('Ponto (2; 0), girando antes'), lerD = p.leitura('Esticando antes');

  function atualizar() {
    const um = limitar(k.valor, 0, 1), dois = limitar(k.valor - 1, 0, 1), t = rad(ang.valor);
    const gira = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)], estica = (q, f) => [q[0], q[1] * f];
    const casos = [[E, (q) => estica(gira(q, t * um), 1 + 2 * dois), lerE], [D, (q) => gira(estica(q, 1 + 2 * um), t * dois), lerD]];
    for (const [c, fn, ler] of casos) {
      c.forma.pontos(QUADRO.map((q) => { const [x, z] = fn(q); return [c.cx + x, 0, z]; }));
      const [x, z] = fn([2, 0]); c.ponto.position.set(c.cx + x, -0.3, z); ler(`(${br(x, 2)}; ${br(z, 2)})`);
    }
    p.desenhar();
  }
  atualizar();
}
