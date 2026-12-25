import { br } from '../palco.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'Dois gráficos de um segundo de controle. Em cima, a velocidade real da roda e os pulsos que o programa leu. Embaixo, o comando do PWM. No meio, o programa acorda atrasado.';
export const dica = 'Com o porteiro, um ciclo atrasado desliga o motor. Sem ele, o PI freia uma roda que estava boa. Dividindo pelo tempo que passou, nada acontece. Aumente o atraso e compare.';
export const opcoes = { plano: true, altura: 4.1, alvo: [0, 0, 0], proporcao: 1.55 };
export const estatica = true;

const ATRASO = 40, CICLOS = 100;
/** A roda pesada do capítulo, já em regime. Devolve [ciclo, pulsos lidos, velocidade real, pwm] a cada despertar. */
export function ensaio(perdidos, regra) {
  let integral = 667, falha = false, v = 60, pos = 0, pwm = 667; const saida = [];
  for (let c = 0; c < CICLOS; c++) {
    const janelas = c === ATRASO ? 1 + perdidos : 1, nova = pos + v * janelas, lidos = Math.round(nova) - Math.round(pos); pos = nova;
    const medido = regra === 'tempo' ? Math.round(lidos / janelas) : lidos;
    if (regra === 'porteiro' && (janelas > 1.5 || medido > 180)) falha = true;
    if (falha) { integral = 0; pwm = 0; } else { const e = 60 - medido, livre = 12 * e + integral; pwm = Math.max(0, Math.min(1000, livre)); if ((livre <= 1000 || e < 0) && (livre >= 0 || e > 0)) integral += e; }
    saida.push([c, medido, v, pwm]); v += (1 - Math.exp(-0.01 / 0.12)) * (0.09 * pwm - v);
  }
  return saida;
}

export default function (p) {
  const { COR } = p, comum = { largura: 4.5, xs: [0, CICLOS] };
  const emV = grafico(p, { ...comum, canto: [-2.05, 0, 0.2], altura: 1.5, ys: [0, 250], nomes: ['', ''] }), emU = grafico(p, { ...comum, canto: [-2.05, 0, -1.6], altura: 1.2, ys: [0, 1000], nomes: ['', ''] });
  p.rotulo('pulsos lidos', [-0.6, 0, 1.85], COR.laranja); p.rotulo('roda de verdade', [1.1, 0, 1.85], COR.turquesa); p.rotulo('comando do PWM, em milésimos', [0.2, 0, -0.2], COR.claro);
  for (const [em, vs] of [[emV, [0, 60, 120, 240]], [emU, [0, 500, 1000]]]) vs.forEach((v) => { const [x, y, z] = em(0, v); p.rotulo(String(v), [x - 0.27, y, z], COR.apagado); });
  p.linha([emV(0, 60), emV(CICLOS, 60)], COR.amarelo, 1.5, { tracejada: true }); p.rotulo('1 segundo', [emU(CICLOS, 0)[0] - 0.3, 0, -1.82], COR.apagado);
  const real = p.linha([], COR.turquesa, 4), lido = p.linha([], COR.laranja, 2.5), u = p.linha([], COR.claro, 3);
  const n = p.faixa('Ciclos que ele dormiu', { min: 0, max: 3, passo: 1, valor: 1, aoMudar: mostrar }), regra = p.escolha('O que o programa faz', [['porteiro', 'confere o atraso e desliga'], ['nada', 'acredita no número'], ['tempo', 'divide pelo tempo real']], { aoMudar: mostrar });
  const ll = p.leitura('Leitura no atraso'), lu = p.leitura('Comando seguinte'), lm = p.leitura('Menor velocidade');
  function mostrar() {
    const s = ensaio(n.valor, regra.valor); real.pontos(s.map(([c, , v]) => emV(c, v))); lido.pontos(s.map(([c, m]) => emV(c, m))); u.pontos(s.flatMap(([c, , , w]) => [emU(c, w), emU(c + 1, w)]));
    ll(`${s[ATRASO][1]} pulsos`); lu(`${s[ATRASO][3]} de 1000`); lm(`${br(Math.min(...s.map((v) => v[2])), 0)} pulsos por ciclo`); p.desenhar();
  }
  mostrar();
}
