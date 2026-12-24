import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { DT, avancar, caiu, comando, desenharPendulo, partida, recompensa } from './_pendulo.js';
import { Rede } from './_rede.js';

export const descricao = 'À esquerda, o pêndulo de verdade. À direita, o pêndulo que existe só dentro de uma rede. O de verdade balança ao acaso e cai uma vez; com essas poucas linhas a rede aprende a imitar o movimento, o piloto treina no pêndulo imaginado e depois assume o de verdade.';
export const dica = 'Tudo é treinado ao vivo no seu navegador, e cada recomeço usa um tombo diferente. Aqui o piloto tem só dois números, os ganhos.';
export const opcoes = { camera: [0, -5, 1.5], alvo: [0, 0, 0.75] };

export class Mundo {
  constructor(linhas, s) { this.linhas = linhas; this.s = s; this.rede = new Rede([3, 32, 32, 2], s, { passo: 3e-3, ativacao: 'tanh' }); this.k = 0; this.tam = [0, 1].map((j) => Math.sqrt(linhas.reduce((a, l) => a + (l[3 + j] - l[j]) ** 2, 0) / linhas.length) + 1e-6); }
  estudar(vezes) { const { rede, linhas, tam } = this; for (; vezes-- > 0; this.k++) { for (let b = 0; b < 32; b++) { const l = linhas[this.s.inteiro(linhas.length)], y = rede.frente([l[0] / 0.2, l[1], l[2]]); rede.tras([0, 1].map((j) => (y[j] - (l[3 + j] - l[j]) / tam[j]) / 32)); } rede.aprender(); } }
  prever(x, a) { a = Math.max(-1, Math.min(1, a)); const y = this.rede.frente([x[0] / 0.2, x[1], a]); return [x[0] + this.tam[0] * y[0], x[1] + this.tam[1] * y[1]]; }
}
/** Um tombo de verdade com o motor ao acaso. */
export function tombo(s) { let x = partida(s); const linhas = []; while (!caiu(x) && linhas.length < 200) { const a = s.uniforme(-1, 1), n = avancar(x, a); linhas.push([...x, a, ...n]); x = n; } return linhas; }
/** Sorteia ganhos, testa em sonho e sorteia de novo em volta dos melhores. */
export class Piloto {
  constructor(mundo, s) { Object.assign(this, { mundo, s, meio: [0, 0], raio: [3, 2], volta: 0 }); }
  sonhar() { const { s, mundo } = this, inicio = Array.from({ length: 4 }, () => partida(s)), T = Array.from({ length: 32 }, () => { const g = this.meio.map((m, i) => m + this.raio[i] * s.normal()); let n = 0; for (let x of inicio) for (let k = 0; k < 40; k++) { const a = comando(g, x); n += recompensa(x, a); x = mundo.prever(x, a); if (caiu(x)) { n -= 10; break; } } return [n, g]; }).sort((a, b) => b[0] - a[0]).slice(0, 8).map((e) => e[1]); this.meio = [0, 1].map((i) => T.reduce((a, g) => a + g[i], 0) / 8); this.raio = [0, 1].map((i) => Math.sqrt(T.reduce((a, g) => a + (g[i] - this.meio[i]) ** 2, 0) / 8) + 0.05); this.volta++; }
}
export default function (p) {
  const { COR } = p, real = desenharPendulo(p, COR.turquesa, 1.2), sonho = desenharPendulo(p, COR.laranja, 1.2); real.position.x = -1.1; sonho.position.x = 1.1; p.rotulo('de verdade', [-1.1, 0, -0.25], COR.turquesa); p.rotulo('imaginado', [1.1, 0, -0.25], COR.laranja);
  let s = sorteador(1), fase, linhas, mundo, piloto, x, y, k, resto, espera, quedas; const lf = p.leitura('Agora'), ll = p.leitura('Decisões gravadas'), lq = p.leitura('Quedas de verdade');
  p.inicio(() => { linhas = tombo(s); fase = 0; k = 0; resto = 0; quedas = 0; espera = 0; x = linhas[0].slice(0, 2); y = [0, 0]; mundo = piloto = null; });
  p.quadro((_, dt) => {
    if (dt > 0) for (resto += Math.min(dt, 0.1) * (fase === 0 ? 0.6 : 1); resto >= DT; resto -= DT) {
      if (fase === 0) { if (k < linhas.length) { x = linhas[k++].slice(3); if (k === linhas.length) quedas = +caiu(x); } else if (++espera > 40) { fase = 1; mundo = new Mundo(linhas, s); } }
      else if (fase === 1) { mundo.estudar(8); if (mundo.k >= 800) { fase = 2; piloto = new Piloto(mundo, s); y = partida(s); k = 0; } }
      else if (fase === 2) { y = mundo.prever(y, comando(piloto.meio, y)); if (caiu(y) || ++k > 40) { y = partida(s); k = 0; piloto.sonhar(); } if (piloto.volta >= 8) { fase = 3; x = partida(s); y = [...x]; k = 0; } }
      else if (k < 400) { const a = comando(piloto.meio, x); if (!caiu(x)) { x = avancar(x, a); quedas += +caiu(x); } if (!caiu(y)) y = mundo.prever(y, a); k++; } else p.recomecar();
    }
    real.inclinar(x[0]); sonho.inclinar(y[0]); real.pintar(caiu(x) ? COR.vermelho : COR.turquesa); sonho.visible = fase > 0; lf(['motor ao acaso', `a rede estuda (${br((mundo?.k ?? 0) / 8, 0)}%)`, `o piloto sonha (${piloto?.volta ?? 0} de 8)`, 'pilotando de verdade'][fase]); ll(`${fase ? linhas.length : k}`); lq(`${quedas}`);
  });
}
