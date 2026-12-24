import { br } from '../palco.js';
import { rad, graus, roboDeCima } from './_comum.js';

export const descricao = 'Dois robôs vistos de cima precisam virar para a direita. Um corrige com o seno do erro, o outro com o próprio erro. Quase de costas, o do seno fica parado, hesitando.';
export const dica = 'Em 90° os dois empatam. Em 179° o do seno trava: seno de quase meia-volta é quase zero, e ele acha que está tudo bem. Em 180° ele não sai nunca.';
export const opcoes = { plano: true, altura: 5, alvo: [0, 0, -0.1] };

const GANHO = 2, PERTO = rad(5); // 1/s

export default function (p) {
  const { COR } = p;
  const montar = (x, cor, nome, taxa) => {
    const r = roboDeCima(p, cor, 0.75); r.position.x = x;
    p.seta([x - 1.6, 0.6, -1.75], [x + 1.6, 0.6, -1.75], COR.amarelo, 0.05); p.rotulo('rumo pedido', [x, 0, -2.05], COR.amarelo);
    p.rotulo(nome, [x, 0, 1.75], cor);
    return { r, taxa, e: 0, t: 0 };
  };
  const seno = montar(-2, COR.turquesa, 'gira com o seno do erro', (e) => -GANHO * Math.sin(e));
  const direto = montar(2, COR.laranja, 'gira com o erro', (e) => -GANHO * e);
  const soltar = () => { for (const q of [seno, direto]) { q.e = rad(inicio.valor); q.t = 0; } };
  const inicio = p.faixa('Erro inicial', { min: 5, max: 180, passo: 1, valor: 179, unidade: '°', aoMudar: soltar });
  p.botao('Soltar de novo', soltar, { destaque: true });
  const lerE = p.leitura('Erro do seno agora'), lerS = p.leitura('Seno: até 5°'), lerD = p.leitura('Erro direto: até 5°');
  p.inicio(soltar);

  p.fisica(0.002, (h) => { for (const q of [seno, direto]) { if (Math.abs(q.e) > PERTO + 1e-9) q.t += h; q.e += h * q.taxa(q.e); } });
  p.quadro(() => {
    for (const q of [seno, direto]) q.r.rumo(q.e);
    // Meia-volta exata: o seno do computador não é zero redondo, mas a conta certa é zero.
    if (inicio.valor === 180) { seno.e = Math.PI; seno.r.rumo(Math.PI); }
    lerE(`${br(graus(seno.e), 1)}°`);
    lerS(inicio.valor === 180 ? 'nunca' : `${br(Math.log(Math.tan(rad(inicio.valor) / 2) / Math.tan(PERTO / 2)) / GANHO, 2)} s`);
    lerD(`${br(Math.log(inicio.valor / 5) / GANHO, 2)} s`);
  });
}
