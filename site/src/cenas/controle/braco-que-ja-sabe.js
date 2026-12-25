import { br } from '../palco.js';
import { grafico, ralear, repetir } from './_comum.js';

export const descricao = 'Uma barra presa pela ponta segue uma referência em um plano vertical, com três controladores: só PD, PD com compensação de gravidade e torque calculado. Um gráfico mostra o erro em graus.';
export const dica = 'Comece parado na horizontal, só com PD: a barra pendura 29°. Troque o controlador. Depois minta sobre a massa e veja o que sobra de erro.';
export const opcoes = { plano: true, altura: 3.3, alvo: [1.28, 0, 0.1], proporcao: 1.35 };

const M = 0.5, L = 0.4, B = 0.02, G = 9.81, H = 0.001, T = 10, J = (M * L * L) / 3, GRAU = 180 / Math.PI;
/** O programa do capítulo. Devolve [q, qr, torque] a cada milissegundo. */
export function ensaio({ modo, massa = M, wn = 8, parado = false }) {
  const Kp = J * wn * wn, Kd = 2 * wn * J - B, Je = (massa * L * L) / 3, A = Math.PI / 3, w = 2;
  const ref = (t) => (parado ? [0, 0, 0] : [A * Math.sin(w * t), A * w * Math.cos(w * t), -A * w * w * Math.sin(w * t)]);
  let q = 0, dq = ref(0)[1]; const lista = [];
  for (let i = 0; i < T / H; i++) {
    const [r, dr, ddr] = ref(i * H), e = r - q, de = dr - dq, peso = massa * G * (L / 2) * Math.cos(q);
    const u = modo === 'calculado' ? Je * (ddr + 2 * wn * de + wn * wn * e) + B * dq + peso : Kp * e + Kd * de + (modo === 'gravidade' ? peso : 0);
    lista.push([q, r, u]); dq += (H * (u - B * dq - M * G * (L / 2) * Math.cos(q))) / J; q += H * dq;
  }
  return lista;
}

export default function (p) {
  const { COR, THREE } = p, C = 1.25;
  const barra = (cor, opacidade) => { const g = p.adicionar(new THREE.Group()), b = p.caixote(C, 0.1, 0.1, cor); b.position.x = C / 2; if (opacidade) { b.material.transparent = true; b.material.opacity = opacidade; } g.add(b); return g; };
  const pedido = barra(COR.amarelo, 0.35), real = barra(COR.turquesa); pedido.position.y = 0.15; const eixo = p.roda(0.12, 0.2, COR.claro); eixo.position.y = -0.05;
  const peso = p.seta([0, 0, 0], [0, 0, -1], COR.laranja, 0.022); p.rotulo('amarelo: o pedido', [-0.15, 0, 1.45], COR.amarelo).center.set(0, 0.5); p.rotulo('laranja: o peso', [-0.15, 0, 1.24], COR.laranja).center.set(0, 0.5);
  const g = grafico(p, { em: [1.62, 0, -0.75], largura: 1.15, altura: 1.5, t: [0, T], v: [-40, 40] });
  g.nivel(0, COR.apagado); p.rotulo('erro, ±40°', [1.62, 0, 0.9]).center.set(0, 0.5); p.rotulo('10 s', [2.77, 0, -0.9]).center.set(1, 0.5); const curva = g.curva(COR.turquesa, 2.5), ponto = g.marca(COR.claro, 0.04);

  const muda = { aoMudar: () => p.recomecar() };
  const tarefa = p.escolha('Tarefa', [['parado', 'Parado na horizontal'], ['balanco', 'Vai e volta de 60°']], muda), modo = p.escolha('Controlador', [['pd', 'Só PD'], ['gravidade', 'PD + gravidade'], ['calculado', 'Torque calculado']], muda);
  const massa = p.faixa('Massa que o programa usa', { min: 0.3, max: 0.7, passo: 0.05, valor: 0.5, unidade: 'kg', ...muda }), wn = p.faixa('Rapidez ωn', { min: 4, max: 16, passo: 1, valor: 8, unidade: 'rad/s', ...muda });
  const agora = p.leitura('Erro agora'), pior = p.leitura('Maior erro'), torque = p.leitura('Maior torque'); let dados;
  p.inicio(() => {
    dados = ensaio({ modo: modo.valor, massa: massa.valor, wn: wn.valor, parado: tarefa.valor === 'parado' }); const erros = dados.map(([q, r]) => (r - q) * GRAU);
    curva.dados(ralear(erros, 50).map((e, i) => [i * 50 * H, e])); pior(`${br(Math.max(...erros.map(Math.abs)), 1)}°`); torque(`${br(Math.max(...dados.map(([, , u]) => Math.abs(u))), 2)} N·m`);
  });
  repetir(p, T, (t) => {
    const [q, r] = dados[Math.min(dados.length - 1, Math.round(t / H))]; real.rotation.y = -q; pedido.rotation.y = -r;
    const c = [(C / 2) * Math.cos(q), (C / 2) * Math.sin(q)]; peso.mover([c[0], -0.15, c[1]], [c[0], -0.15, c[1] - 0.5]); const e = (r - q) * GRAU; ponto.em(t, e); agora(`${br(Math.abs(e) < 0.05 ? 0 : e, 1)}°`);
  });
}
