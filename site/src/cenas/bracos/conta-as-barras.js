import { br } from '../palco.js';

export const descricao = 'Barras ligadas em laço por pinos, no plano. Com três barras nada se mexe; com quatro, um motor move tudo; com cinco, são precisos dois.';
export const dica = 'Comece com quatro barras e gire o motor. Depois ponha a escora e procure o controle: sumiu, porque nada mais se mexe.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0.75, 0, 0.45], proporcao: 1.45 };
export const estatica = true;

/** Encontro de dois círculos: o ponto a r1 de A e r2 de B, do lado de cima. */
function encontro([ax, az], [bx, bz], r1, r2) {
  const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  return [ax + (a * dx - h * dz) / d, az + (a * dz + h * dx) / d];
}
const ponta = ([x, z], r, g) => [x + r * Math.cos((g * Math.PI) / 180), z + r * Math.sin((g * Math.PI) / 180)];
const CASOS = {
  3: { nome: '3 barras: triângulo', N: 3, J: 3 }, 4: { nome: '4 barras', N: 4, J: 4 }, x: { nome: '4 barras com escora', N: 5, J: 6 }, 5: { nome: '5 barras', N: 5, J: 5 },
};

export default function (p) {
  const { COR } = p, barras = Array.from({ length: 5 }, () => p.linha([], COR.turquesa, 9)), pinos = Array.from({ length: 6 }, () => p.bola(0.075, COR.claro)), chao = p.linha([], COR.risco, 9), nomes = [1, 2].map((i) => p.rotulo(`motor ${i}`, [0, 0, 0], COR.laranja));
  const caso = p.escolha('Mecanismo', Object.entries(CASOS).map(([k, c]) => [k, c.nome]), { valor: '4', aoMudar: mostrar });
  const m = [p.faixa('Motor 1', { min: 0, max: 360, passo: 1, valor: 60, unidade: '°', aoMudar: mostrar }), p.faixa('Motor 2', { min: 0, max: 360, passo: 1, valor: 120, unidade: '°', aoMudar: mostrar })];
  const lp = p.leitura('Peças, com o chão'), lj = p.leitura('Pinos'), lm = p.leitura('3 × (peças − 1 − pinos) + pinos');
  function mostrar() {
    const c = CASOS[caso.valor], M = 3 * (c.N - 1 - c.J) + c.J, A = [0, 0]; let B = [1.5, 0], ligas, pts;
    if (caso.valor === '3') { const C = encontro(A, B, 1.3, 1.1); ligas = [[A, C], [C, B]]; pts = [A, B, C]; }
    else if (caso.valor === '5') { const P = ponta(A, 0.45, m[0].valor), Q = ponta(B, 0.45, m[1].valor), C = encontro(P, Q, 1.25, 1.25); ligas = [[A, P], [P, C], [C, Q], [Q, B]]; pts = [A, B, P, Q, C]; }
    else { const P = ponta(A, 0.5, caso.valor === 'x' ? 60 : m[0].valor), C = encontro(P, B, 1.5, 1.1); ligas = [[A, P], [P, C], [C, B]]; if (caso.valor === 'x') ligas.push([A, C]); pts = [A, B, P, C]; }
    const em = ([x, z], y = 0) => [x, y, z];
    barras.forEach((l, i) => { l.pontos(ligas[i] ? ligas[i].map((q) => em(q)) : []); l.material.color.set(M && (i === 0 || (M === 2 && i === 3)) ? COR.laranja : COR.turquesa); });
    pinos.forEach((b, i) => { b.visible = i < pts.length; if (b.visible) b.position.set(...em(pts[i], -0.2)); }); chao.pontos([em(A, 0.1), em(B, 0.1)]);
    m.forEach((f, i) => f.mostrar(i < M)); nomes.forEach((r, i) => { r.visible = i < M; r.position.set(i ? 1.5 : 0, 0, -0.2); });
    lp(br(c.N, 0)); lj(br(c.J, 0)); lm(`${M} ${M === 1 ? 'grau' : 'graus'} de liberdade`); p.desenhar();
  }
  mostrar();
}
