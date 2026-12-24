import { br } from '../palco.js';
import { amostrar } from './_comum.js';

export const descricao = 'A curva a elevado a t e, ao lado, duas barras: a altura da curva em um ponto e a inclinação dela no mesmo ponto. Só com a base e as duas barras ficam iguais em qualquer lugar.';
export const dica = 'Ande com o tempo: a proporção entre as barras não muda, só depende da base. Agora ajuste a base até as duas empatarem. Você acabou de achar o e.';
export const opcoes = { plano: true, altura: 5.7, alvo: [1, 0, 2.1] };
export const estatica = true;

const X = (t) => 1.7 * t - 0.6, Z = (v) => 0.5 * v;

export default function (p) {
  const { COR } = p;
  p.linha([[X(-1.2), 0, 0], [X(1.8), 0, 0]], COR.apagado, 1.5); p.linha([[X(0), 0, 0], [X(0), 0, 4.5]], COR.apagado, 1.5);
  for (const t of [-1, 0, 1]) p.rotulo(t ? `t = ${br(t, 0)} s` : '0', [X(t), 0, -0.22]);
  const curva = p.linha([], COR.claro, 3), tangente = p.linha([], COR.laranja, 3), ponto = p.bola(0.09, COR.turquesa), prumo = p.linha([], COR.turquesa, 3);
  const barra = (cor, x, nome, z = -0.22) => { const b = p.caixote(0.6, 0.2, 1, cor); b.position.x = x; p.rotulo(nome, [x, 0, z], cor); return (h) => { b.scale.z = Math.max(0.005, h); b.position.z = h / 2; }; };
  const altura = barra(COR.turquesa, 3.2, 'altura'), inclina = barra(COR.laranja, 4.5, 'inclinação', -0.5), nivel = p.linha([], COR.claro, 1.5, { tracejada: true });

  const a = p.faixa('Base a', { min: 1.5, max: 3.5, passo: 0.01, valor: 2, aoMudar: atualizar });
  const t = p.faixa('Tempo', { min: -1, max: 1.5, passo: 0.01, valor: 1, unidade: 's', aoMudar: atualizar });
  p.botao('Usar o e', () => { a.definir(2.72); atualizar(); });
  const lerA = p.leitura('Altura'), lerI = p.leitura('Inclinação'), lerR = p.leitura('Inclinação ÷ altura');

  function atualizar() {
    // O deslizante anda de centésimo em centésimo: em 2,72 a cena usa o e de verdade.
    const base = a.valor === 2.72 ? Math.E : a.valor, u = t.valor, h = base ** u, m = h * Math.log(base);
    curva.pontos(amostrar(-1.2, 1.7, 80, (s) => [X(s), 0, Z(base ** s)]).filter((q) => q[2] < 4.5));
    const d = 0.55 / Math.hypot(1, m * 0.3);
    tangente.pontos([-d, d].map((s) => [X(u + s), -0.1, Z(h + m * s)]));
    ponto.position.set(X(u), -0.2, Z(h)); prumo.pontos([[X(u), 0.1, 0], [X(u), 0.1, Z(h)]]);
    altura(Z(h)); inclina(Z(m)); nivel.pontos([[2.8, -0.3, Z(h)], [4.95, -0.3, Z(h)]]);
    lerA(br(h, 3)); lerI(br(m, 3)); lerR(br(Math.log(base), 3));
    p.desenhar();
  }
  atualizar();
}
