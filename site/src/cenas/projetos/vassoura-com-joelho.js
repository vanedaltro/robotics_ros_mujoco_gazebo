import { br, limitar, rk4 } from '../palco.js';
import { grafico, repetir } from '../controle/_comum.js';

export const descricao = 'Uma perna com joelho, em pé sobre uma roda motorizada, é solta inclinada. O leitor escolhe a inclinação e o torque máximo dos motores e vê a roda correr para debaixo da perna, ou não chegar a tempo.';
export const dica = 'Com 30° e 5 N·m o motor passa o começo no limite e mesmo assim resolve. Baixe para 3 N·m e solte de novo. Depois procure a maior inclinação que cada motor recupera.';
export const opcoes = { plano: true, altura: 2.95, alvo: [0.15, 0, 1.08], proporcao: 1.55 };

const G = 9.81, H = 0.004, DUR = 8;
// Ganhos do LQR do capítulo e os do experimento, projetados com o modelo que esquece a reação do motor na perna.
export const GANHOS = {
  certo: [[-2.0864, 30.0799, 6.4398, -3.7865, 11.5562, 3.5825], [-0.8043, 13.5374, 20.3569, -1.6895, 6.6231, 5.5657]],
  fantasma: [[-2.2083, 36.3019, 10.5334, -3.9295, 13.8588, 4.9374], [-0.3514, 5.7517, 18.3052, -0.8154, 3.6477, 4.5437]],
};
const det = ([[a, b, c], [d, e, f], [g, h, i]]) => a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
const resolver3 = (M, v) => { const D = det(M); return [0, 1, 2].map((j) => det(M.map((l, i) => l.map((x, k) => (k === j ? v[i] : x)))) / D); };

/** Estado: avanço, inclinação do 1º elo, joelho e as três velocidades. Devolve [estado, pedido da roda, entregue]. */
export function soltar(graus, limite, ganhos = GANHOS.certo) {
  const pede = (x) => ganhos.map((k) => -k.reduce((s, v, i) => s + v * x[i], 0));
  const campo = (x) => {
    const [, a0, b, vs, va, vb] = x, a = a0 + Math.PI, [t1, t2] = pede(x).map((t) => limitar(t, -limite, limite)), { sin, cos } = Math, sa = sin(a), sab = sin(a + b), cab = cos(a + b), cb = cos(b);
    const M = [[6, 2 * cos(a) + cab, cab], [2 * cos(a) + cab, 2 * cb + 3, cb + 1], [cab, cb + 1, 1]];
    const resto = [-va * (va * (2 * sa + sab) + vb * sab) - vb * (va + vb) * sab, -2 * va * vb * sin(b) - vb * vb * sin(b) + 2 * G * sa + G * sab, va * va * sin(b) + G * sab];
    return [vs, va, vb, ...resolver3(M, [10 * t1 - resto[0], t1 - resto[1], t2 - resto[2]])];
  };
  const linhas = []; let x = [0, (graus * Math.PI) / 180, 0, 0, 0, 0];
  for (let k = 0; k <= DUR / H; k++) { const [t1] = pede(x); linhas.push([x, t1, limitar(t1, -limite, limite)]); if (Math.min(Math.cos(x[1]), Math.cos(x[1]) + Math.cos(x[1] + x[2])) < -0.03) break; // a perna bateu no chão
    x = rk4(campo, x, H); }
  return { linhas, caiu: linhas.length < DUR / H, dePe: linhas.length > DUR / H && Math.max(Math.abs(x[1]), Math.abs(x[2])) < 0.02 };
}

export default function (p) {
  const { COR } = p, X0 = -1.75, Z = 0.1;
  p.linha([[-2.4, 0, 0], [2.7, 0, 0]], COR.apagado, 2);
  const riscos = Array.from({ length: 8 }, (_, i) => [p.linha([[0, 0, 0], [0, 0, -0.07]], COR.apagado, 2), p.rotulo('', [0, 0, 0]), i]);
  const roda = p.roda(0.1, 0.05, COR.risco), raio = p.caixote(0.17, 0.06, 0.02, COR.claro), elos = [p.linha([], COR.turquesa, 8), p.linha([], COR.laranja, 8)], massas = [p.bola(0.07, COR.turquesa), p.bola(0.07, COR.laranja)];
  const g = grafico(p, { em: [1.05, 0, 1.15], largura: 1.25, altura: 1, t: [0, 2.5], v: [-20, 20] }), cima = g.nivel(5, COR.vermelho), baixo = g.nivel(-5, COR.vermelho), pediu = g.curva(COR.apagado, 2), deu = g.curva(COR.turquesa, 4), marca = g.marca(COR.claro, 0.03);
  p.rotulo('torque da roda', [1.05, 0, 2.3]).center.set(0, 0.5); p.rotulo('2,5 s', [2.3, 0, 1.03]).center.set(1, 0.5);
  const muda = { aoMudar: () => p.recomecar() }, graus = p.faixa('Solta inclinado', { min: 2.5, max: 60, passo: 2.5, valor: 30, casas: 1, unidade: '°', ...muda }), limite = p.faixa('Motor entrega até', { min: 3, max: 20, passo: 1, valor: 5, unidade: 'N·m', ...muda }), quem = p.escolha('Controle projetado', [['certo', 'Com a reação na perna'], ['fantasma', 'Esquecendo a reação']], muda);
  const lp = p.leitura('A roda pediu até'), la = p.leitura('Andou'), lf = p.leitura('No fim');
  const sinal = -1; // o desenho é espelhado: ele cai e anda para a direita
  let q;
  p.inicio(() => {
    q = soltar(graus.valor, limite.valor, GANHOS[quem.valor]);
    const pico = Math.max(...q.linhas.map((l) => Math.abs(l[1]))), teto = Math.min(40, 1.1 * Math.max(pico, limite.valor)), pares = (i) => q.linhas.map((l, k) => [k * H, sinal * l[i]]).filter(([t], k) => t <= 2.5 && k % 3 === 0);
    g.v = [-teto, teto]; cima.em(limite.valor); baixo.em(-limite.valor); pediu.dados(pares(1)); deu.dados(pares(2));
    lp(`${br(pico, 1)} N·m`); la(`${br(Math.max(...q.linhas.map((l) => Math.abs(l[0][0]))), 2)} m`); lf(q.dePe ? 'de pé' : q.caiu ? `caiu em ${br((q.linhas.length - 1) * H, 1)} s` : 'balançando');
  });
  repetir(p, DUR, (t) => {
    const k = Math.min(q.linhas.length - 1, Math.round(t / H)), [x, , deuAgora] = q.linhas[k], s = -x[0], rola = Math.max(0, s - 1.9), eixo = X0 + s - rola;
    const ponta = (o, ang) => [o[0] + Math.sin(ang), 0, o[2] + Math.cos(ang)], base = [eixo, 0, Z], joelho = ponta(base, x[1]), topo = ponta(joelho, x[1] + x[2]);
    roda.position.set(eixo, 0, Z); raio.position.set(eixo, -0.03, Z); raio.rotation.y = s / 0.1; elos[0].pontos([base, joelho]); elos[1].pontos([joelho, topo]); massas[0].position.set(...joelho); massas[1].position.set(...topo);
    const de = Math.ceil(rola - 0.6); for (const [r, n, i] of riscos) { const m = de + i, xx = X0 + m - rola, ve = xx > -2.35 && xx < 1.95; r.visible = n.visible = ve; r.position.x = xx; n.position.set(xx, 0, -0.17); n.texto(`${m} m`); }
    marca.em(Math.min(t, 2.5, (q.linhas.length - 1) * H), sinal * deuAgora); marca.visible = t <= 2.5;
  }, { pausa: 1 });
}
