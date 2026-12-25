import { br, rk4 } from '../palco.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'Dois gráficos da arrancada de um motor. Em cima, a corrente que sai da bateria. Embaixo, a tensão que sobra para a placa, com uma linha vermelha na tensão em que ela reinicia.';
export const dica = 'Triplique a resistência da bateria, para 0,36 Ω, e a placa reinicia. Depois conserte sem trocar a bateria: suba o comando em rampa.';
export const opcoes = { plano: true, altura: 4.1, alvo: [0, 0, 0], proporcao: 1.55 };
export const estatica = true;

const V0 = 12.6, R = 0.8, L = 0.004, K = 0.08, B = 0.002, J = 0.002, FIM = 0.5, H = 0.0005;
/** Arrancada com o comando subindo de 0 a 1 em `rampa` segundos: [t, corrente da bateria, tensão no terminal]. */
export function arrancada(rb, rampa) {
  const D = (t) => (rampa > 0 ? Math.min(1, t / rampa) : 1); let x = [0, 0]; const saida = [];
  for (let k = 0; k <= FIM / H; k++) {
    const t = k * H, d = D(t), sai = d * x[0]; saida.push([t, sai, V0 - rb * sai]);
    x = rk4(([i, w]) => [(d * (V0 - rb * d * i) - R * i - K * w) / L, (K * i - B * w) / J], x, H);
  }
  return saida;
}

export default function (p) {
  const { COR } = p, comum = { largura: 4.5, xs: [0, 1000 * FIM] };
  const emI = grafico(p, { ...comum, canto: [-2.1, 0, 0.35], altura: 1.3, ys: [0, 15], nomes: ['', ''] }), emV = grafico(p, { ...comum, canto: [-2.1, 0, -1.55], altura: 1.3, ys: [6, 13], nomes: ['', ''] });
  p.rotulo('corrente da bateria', [0.2, 0, 1.82], COR.laranja); p.rotulo('tensão que chega na placa', [0.2, 0, -0.08], COR.turquesa);
  for (const [em, vs, u] of [[emI, [0, 5, 10, 15], 'A'], [emV, [6, 9, 12], 'V']]) vs.forEach((v) => { const [x, y, z] = em(0, v); p.rotulo(`${v} ${u}`, [x - 0.27, y, z], COR.apagado); });
  [0, 100, 200, 300, 400, 500].forEach((t) => { const [x, y] = emV(t, 6); p.rotulo(t === 500 ? '500 ms' : String(t), [x, y, -1.75], COR.apagado); });
  const ci = p.linha([], COR.laranja, 3.5), cv = p.linha([], COR.turquesa, 3.5), corte = p.linha([], COR.vermelho, 2, { tracejada: true }), marca = p.linha([], COR.vermelho, 2);
  const rb = p.faixa('Resistência da bateria', { min: 0.04, max: 0.5, passo: 0.02, valor: 0.12, unidade: 'Ω', aoMudar: mostrar }), rampa = p.faixa('Rampa do comando', { min: 0, max: 400, passo: 20, valor: 0, unidade: 'ms', aoMudar: mostrar }), queda = p.faixa('A placa reinicia abaixo de', { min: 7, max: 11, passo: 0.1, valor: 9.5, unidade: 'V', aoMudar: mostrar });
  const lp = p.leitura('Pico'), lt = p.leitura('Menor tensão'), ls = p.leitura('A placa');
  function mostrar() {
    const s = arrancada(rb.valor, rampa.valor / 1000), pico = Math.max(...s.map((v) => v[1])), menor = Math.min(...s.map((v) => v[2])), caiu = s.find((v) => v[2] < queda.valor), poucos = s.filter((_, k) => k % 4 === 0);
    ci.pontos(poucos.map(([t, i]) => emI(1000 * t, i))); cv.pontos(poucos.map(([t, , v]) => emV(1000 * t, v))); corte.pontos([emV(0, queda.valor), emV(1000 * FIM, queda.valor)]);
    marca.pontos(caiu ? [emV(1000 * caiu[0], 6), emV(1000 * caiu[0], 13)] : []); cv.material.color.set(caiu ? COR.vermelho : COR.turquesa);
    lp(`${br(pico, 1)} A`); lt(`${br(menor, 2)} V`); ls(caiu ? `reinicia aos ${br(1000 * caiu[0], 0)} ms` : 'continua ligada'); p.desenhar();
  }
  mostrar();
}
