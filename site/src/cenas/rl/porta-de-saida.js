import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { DT, LQR, avancar, caiu, comando, desenharPendulo, partida } from './_pendulo.js';

export const descricao = 'Dois pêndulos: um se equilibra, o outro se joga no chão. Uma coluna ao lado de cada um mostra quanto cada comportamento custa em média. O mais barato é o que o aluno aprende.';
export const dica = 'Com muita hesitação e queda grátis, cair sai mais barato, e é isso que o aluno aprende. Aumente a multa da queda até a porta fechar, ou tire a hesitação.';
export const opcoes = { camera: [0, -6.6, 2.5], alvo: [0, 0, 0.95] };

const GAMA = 0.98;
/** Custo médio descontado da nota só de custos do capítulo 8.10. */
export function custoMedio(politica, hesita, multa, quantos = 600, s = sorteador(2)) {
  let total = 0;
  for (let n = 0; n < quantos; n++) {
    let x = partida(s), antes = 0, peso = 1;
    for (let k = 0; k < 400; k++) {
      const a = Math.min(1, Math.max(-1, politica(x) + hesita * s.normal()));
      total += peso * DT * (25 * x[0] ** 2 + 0.1 * a * a + 0.0001 * ((a - antes) / DT) ** 2);
      x = avancar(x, a); antes = a;
      if (caiu(x)) { total += peso * multa; break; }
      peso *= GAMA;
    }
  }
  return total / quantos;
}
// Torque máximo sempre para a frente derruba o pêndulo em 0,3 s.
export const POLITICAS = { 'ficar em pé (LQR)': (x) => comando(LQR, x), 'se jogar no chão': () => 1 };

export default function (p) {
  const { COR } = p;
  p.piso(12, 24);
  const lados = Object.entries(POLITICAS).map(([nome, politica], i) => {
    const x = i ? 1.2 : -2.1, cor = i ? COR.laranja : COR.turquesa, g = desenharPendulo(p, cor, 1.5);
    g.position.set(x, 0, 0);
    const coluna = p.caixote(0.4, 0.4, 1, cor); coluna.position.x = x + 1.3;
    p.rotulo(nome, [x + 0.35, -0.7, 0], cor);
    return { politica, g, cor, coluna, h: 0, custo: 0, valor: p.rotulo('', [0, 0, 0], cor), x: x + 1.3, x2: [0.12, 0], caiu: false };
  });
  const escolha = p.rotulo('', [0, 0, 0], COR.claro);
  const hesita = p.faixa('Hesitação do aluno (σ)', { min: 0, max: 1, passo: 0.05, valor: 1, aoMudar: calcular });
  const multa = p.faixa('Multa por cair', { min: 0, max: 10, passo: 0.1, valor: 0, casas: 1, aoMudar: calcular });
  const le = p.leitura('Custo de ficar em pé'), lj = p.leitura('Custo de se jogar'), la = p.leitura('O aluno aprende a');
  function calcular() {
    lados.forEach((l) => { l.custo = custoMedio(l.politica, hesita.valor, multa.valor); });
    le(br(lados[0].custo, 3)); lj(br(lados[1].custo, 3)); la(lados[0].custo <= lados[1].custo ? 'ficar em pé' : 'cair');
  }
  calcular();

  let s, relogio;
  p.inicio(() => { s = sorteador(8); relogio = 0; lados.forEach((l) => { l.x2 = [0.12, 0]; l.caiu = false; }); });
  p.fisica(DT * 1.5, () => {
    if (++relogio > 160) { relogio = 0; lados.forEach((l) => { l.x2 = [0.12, 0]; l.caiu = false; }); }
    for (const l of lados) {
      if (l.caiu) { l.x2[0] += Math.sign(l.x2[0]) * 0.05 * (Math.abs(l.x2[0]) < 1.45); continue; }
      l.x2 = avancar(l.x2, l.politica(l.x2) + hesita.valor * s.normal()); l.caiu = caiu(l.x2);
    }
  });
  p.quadro((_, dt) => {
    const f = p.tocando ? 1 - Math.exp(-8 * dt) : 1;
    for (const l of lados) {
      // Raiz quadrada na altura: custos de 0,03 e de 7 cabem na mesma tela.
      l.h += f * (Math.sqrt(l.custo) * 0.8 - l.h);
      l.coluna.scale.z = Math.max(0.01, l.h); l.coluna.position.z = l.h / 2;
      l.valor.texto(`custa ${br(l.custo, 3)}`); l.valor.position.set(l.x, 0, l.h + 0.18);
      l.g.inclinar(l.x2[0]); l.g.pintar(l.caiu ? COR.vermelho : l.cor);
    }
    const v = lados[0].custo <= lados[1].custo ? lados[0] : lados[1];
    escolha.texto('mais barato: é este que ele aprende'); escolha.position.set(0.7 * (v.x - 0.6), 0, Math.max(v.h + 0.45, 1.95));
  });
}
