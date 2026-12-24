import { br, limitar } from '../palco.js';
import { amostrar, rad, graus, roboDeCima } from './_comum.js';

export const descricao = 'Dois robôs iguais, vistos de cima, recebem o mesmo rumo. O da esquerda gira o que a subtração manda; o da direita gira pelo caminho mais curto.';
export const dica = 'Rumo 179° e alvo −179°: são vizinhos, separados pela emenda da contagem. Aperte Girar e veja quem dá a volta inteira para andar dois graus.';
export const opcoes = { plano: true, altura: 6, alvo: [0, 0, 0] };

const RITMO = rad(120); // rad/s

export default function (p) {
  const { COR } = p;
  const montar = (x, titulo, cor) => {
    p.linha(amostrar(0, 2 * Math.PI, 72, (a) => [x + 1.45 * Math.cos(a), 0.5, 1.45 * Math.sin(a)]), COR.risco, 1.5);
    p.linha([[x - 1.6, 0.4, 0], [x - 1.1, 0.4, 0]], COR.apagado, 3); p.rotulo('±180°', [x - 1.98, 0, 0.02]); p.rotulo('0°', [x + 1.7, 0, 0]);
    p.rotulo(titulo, [x, 0, 2.15], cor);
    const r = roboDeCima(p, cor, 0.5); r.position.x = x;
    return { x, r, arco: p.linha([], cor, 5), alvo: p.seta([x, 0.3, 0], [x + 1, 0.3, 0], COR.laranja, 0.05), giro: 0 };
  };
  const conta = montar(-2.3, 'alvo − atual', COR.apagado), curto = montar(2.45, 'menor giro', COR.turquesa);
  let anda = false;
  const zerar = () => { anda = false; conta.giro = curto.giro = 0; };
  const opc = { min: -180, max: 180, passo: 1, unidade: '°', aoMudar: zerar };
  const atual = p.faixa('Rumo atual', { ...opc, valor: 179 }), alvo = p.faixa('Alvo', { ...opc, valor: -179 });
  p.botao('Girar', () => { zerar(); anda = true; }, { destaque: true });
  const lerC = p.leitura('Alvo − atual'), lerM = p.leitura('Menor giro');
  p.inicio(zerar);

  p.quadro((_, dt) => {
    const a = rad(atual.valor), d = rad(alvo.valor) - a, m = Math.abs(d) < 1e-9 ? 0 : Math.atan2(Math.sin(d), Math.cos(d));
    for (const [q, total] of [[conta, d], [curto, m]]) {
      if (anda) q.giro += limitar(total - q.giro, -RITMO * dt, RITMO * dt);
      const ate = a + total;
      q.r.rumo(a + q.giro); q.alvo.mover([q.x, 0.3, 0], [q.x + 1.4 * Math.cos(ate), 0.3, 1.4 * Math.sin(ate)]);
      q.arco.pontos(Math.abs(total) < 0.005 ? [] : amostrar(a, ate, 60, (u) => [q.x + 1.25 * Math.cos(u), 0.1, 1.25 * Math.sin(u)]));
    }
    conta.arco.material.color.set(Math.abs(d) > Math.PI + 1e-9 ? COR.vermelho : COR.apagado);
    lerC(`${br(graus(d), 0)}°`); lerM(`${br(graus(m), 0)}°`);
  });
}
