import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { LQR, DT, PASSOS, avancar, caiu, comando, desenharPendulo, testar } from './_pendulo.js';

export const descricao = 'Dezesseis pêndulos tentam se equilibrar, cada um com ganhos sorteados. Os quatro melhores geram a próxima turma. Na frente, o LQR e o centro da turma enfrentam o mesmo atraso.';
export const dica = 'Turquesa: os 4 melhores da rodada. Vermelho: caiu. Ninguém contou o atraso ao algoritmo. Ponha o atraso em zero e veja se o aprendizado ainda ganha do LQR.';
export const opcoes = { camera: [0, -6.2, 3.3], alvo: [0, 0.35, 0.55] };

const RODADAS = 12, RAPIDEZ = 2.5;

/** Uma rodada de entropia cruzada: sorteia 16 pares, dá nota e recentra nos 4 melhores. */
export function rodar(turma, s, atraso) {
  const candidatos = Array.from({ length: 16 }, () => turma.centro.map((c, i) => c + turma.largura[i] * s.normal()));
  const notas = candidatos.map((g) => testar(g, s, 10, atraso).nota);
  const melhores = notas.map((_, i) => i).sort((a, b) => notas[b] - notas[a]).slice(0, 4);
  const centro = [0, 1].map((i) => melhores.reduce((v, k) => v + candidatos[k][i], 0) / 4);
  const largura = [0, 1].map((i) => Math.sqrt(melhores.reduce((v, k) => v + (candidatos[k][i] - centro[i]) ** 2, 0) / 4) + 0.1);
  return { candidatos, melhores, centro, largura };
}

export default function (p) {
  const { COR } = p;
  p.piso(16, 32).position.y = 1;
  const turmaD = Array.from({ length: 16 }, (_, i) => { const g = desenharPendulo(p, COR.apagado, 0.72); g.position.set(-2.9 + (i % 8) * 0.83, 1.1 + Math.floor(i / 8) * 1.3, 0); return g; });
  const duelo = [['LQR', COR.laranja, -1.4], ['aprendido', COR.turquesa, 1.4]].map(([nome, cor, x]) => { const g = desenharPendulo(p, cor, 1.15); g.position.set(x, -1.1, 0); return { g, nome: p.rotulo(nome, [x, -1.5, 0], cor), cor }; });

  let turma, s, rodada, corridas, relogio;
  const atraso = p.faixa('Atraso do comando', { min: 0, max: 100, passo: 20, valor: 80, unidade: 'ms', aoMudar: () => p.recomecar() });
  const lr = p.leitura('Rodada'), lg = p.leitura('Ganhos no centro'), la = p.leitura('Nota do aprendido (máx. 200)'), ll = p.leitura('Nota do LQR');

  const corrida = (ganhos) => ({ ganhos, x: [0.12, 0], fila: new Array(atraso.valor / 20).fill(0), caiu: false });
  function novaRodada() {
    turma = rodar(turma, s, atraso.valor / 20); rodada++; relogio = 0;
    corridas = [...turma.candidatos, LQR, turma.centro].map(corrida);
    lr(`${rodada} de ${RODADAS}`); lg(turma.centro.map((v) => br(v, 2)).join(' e '));
    la(br(testar(turma.centro, sorteador(1), 100, atraso.valor / 20).nota, 1));
  }
  p.inicio(() => { s = sorteador(3); turma = { centro: [0, 0], largura: [1, 1] }; rodada = 0; ll(br(testar(LQR, sorteador(1), 100, atraso.valor / 20).nota, 1)); novaRodada(); });
  p.fisica(DT / RAPIDEZ, () => {
    if (++relogio > PASSOS) { // fim dos 4 s: nova turma, ou repete a última
      if (relogio < PASSOS + 30) return;
      if (rodada < RODADAS) novaRodada();
      else { relogio = 0; corridas = corridas.map((c) => corrida(c.ganhos)); }
      return;
    }
    for (const c of corridas) {
      if (c.caiu) { c.x[0] += Math.sign(c.x[0]) * 0.06 * (Math.abs(c.x[0]) < 1.45); continue; }
      c.fila.push(comando(c.ganhos, c.x)); c.x = avancar(c.x, c.fila.shift()); c.caiu = caiu(c.x);
    }
  });
  p.quadro(() => {
    turmaD.forEach((g, i) => { g.inclinar(corridas[i].x[0]); g.pintar(corridas[i].caiu ? COR.vermelho : turma.melhores.includes(i) ? COR.turquesa : COR.apagado); });
    duelo.forEach(({ g, cor }, i) => { const c = corridas[16 + i]; g.inclinar(c.x[0]); g.pintar(c.caiu ? COR.vermelho : cor); });
  });
}
