import { br } from '../palco.js';
import { grafico, repetir } from '../controle/_comum.js';
import { sorteador } from './_comum.js';

export const descricao = 'Um carrinho anda a 1 metro por segundo. Uma cópia simulada começa 60 centímetros atrás e parada, e se corrige pelo sensor. Dois gráficos mostram os erros de posição e de velocidade da cópia.';
export const dica = 'Meça a posição e veja a cópia descobrir também a velocidade. Troque para o sensor de velocidade: a distância nunca some. Depois ponha ruído e aumente a pressa.';
export const opcoes = { plano: true, altura: 3.2, alvo: [0, 0, 1.02], proporcao: 1.4 };

const H = 0.005, T = 3;
/** Observador de Luenberger. Medindo posição, os dois polos ficam em −s. Devolve [p, p̂, v̂] a cada 5 ms. */
export function observar({ sensor = 'posicao', s = 4, ruido = 0, atraso = 0.6 }) {
  const sorte = sorteador(66), [l1, l2] = sensor === 'posicao' ? [2 * s, s * s] : [0, s]; let P = 0, p = -atraso, v = 0; const lista = [];
  for (let i = 0; i <= Math.round(T / H); i++) { lista.push([P, p, v]); const n = sorte.normal(0, ruido), nu = sensor === 'posicao' ? P + n - p : 1 + n - v; [p, v] = [p + H * (v + l1 * nu), v + H * l2 * nu]; P += H; }
  return lista;
}

export default function (p) {
  const { COR, THREE } = p, X = (m) => -1.35 + m * 0.88;
  const carro = (cor, y, opacidade) => { const g = p.adicionar(new THREE.Group()), c = p.caixote(0.42, 0.2, 0.17, cor), rs = [-0.13, 0.13].map((x) => { const r = p.roda(0.07, 0.08, COR.claro); r.position.set(x, -0.1, 0.07); return r; }); c.position.z = 0.2; if (opacidade) [c, ...rs].forEach((m) => { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = opacidade; }); g.add(c, ...rs); g.position.y = y; return g; };
  const real = carro(COR.turquesa, 0.3), copia = carro(COR.laranja, -0.1, 0.6), chao = p.caixote(3.9, 0.6, 0.03, COR.risco); chao.position.set(-0.05, 0.1, -0.015);
  p.rotulo('robô', [-1.95, 0, 0.72], COR.turquesa).center.set(0, 0.5); p.rotulo('cópia no computador', [-1.95, 0, 0.52], COR.laranja).center.set(0, 0.5);
  const ge = grafico(p, { em: [-1.9, 0, 1.12], largura: 1.7, altura: 0.95, t: [0, T], v: [-0.2, 1] }), gv = grafico(p, { em: [0.15, 0, 1.12], largura: 1.7, altura: 0.95, t: [0, T], v: [-1, 2] });
  ge.nivel(0, COR.turquesa); gv.nivel(0, COR.turquesa); p.rotulo('erro de posição', [-1.9, 0, 2.2]).center.set(0, 0.5); p.rotulo('erro de velocidade', [0.15, 0, 2.2]).center.set(0, 0.5); const ce = ge.curva(COR.laranja, 3), cv = gv.curva(COR.laranja, 3), me = ge.marca(COR.claro, 0.025), mv = gv.marca(COR.claro, 0.025);
  const muda = { aoMudar: () => p.recomecar() }, sensor = p.escolha('O sensor mede', [['posicao', 'Posição'], ['velocidade', 'Velocidade']], muda), s = p.faixa('Pressa da cópia', { min: 1, max: 20, passo: 1, valor: 4, unidade: '1/s', ...muda }), ruido = p.faixa('Ruído do sensor', { min: 0, max: 10, passo: 1, valor: 0, unidade: '×0,01', ...muda });
  const lp = p.leitura('Erro de posição'), lv = p.leitura('Erro de velocidade'), lt = p.leitura('Tremor da velocidade no fim'); let dados;
  p.inicio(() => { dados = observar({ sensor: sensor.valor, s: s.valor, ruido: ruido.valor / 100 }); const leve = dados.map((d, i) => [i * H, d]).filter((_, i) => i % 4 === 0); ce.dados(leve.map(([t, d]) => [t, d[0] - d[1]])); cv.dados(leve.map(([t, d]) => [t, 1 - d[2]])); const fim = dados.slice(-200).map((d) => d[2]), m = fim.reduce((a, b) => a + b, 0) / 200; lt(`${br(Math.sqrt(fim.reduce((a, b) => a + (b - m) ** 2, 0) / 200), 2)} m/s`); });
  repetir(p, T, (t) => { const [P, q, v] = dados[Math.min(dados.length - 1, Math.round(t / H))]; real.position.x = X(P); copia.position.x = Math.max(-1.9, X(q)); me.em(t, P - q); mv.em(t, 1 - v); const z = (x) => br(Math.abs(x) < 0.005 ? 0 : x, 2); lp(`${z(P - q)} m`); lv(`${z(1 - v)} m/s`); }, { ritmo: 0.6 });
}
