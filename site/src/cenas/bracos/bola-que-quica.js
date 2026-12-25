import { br } from '../palco.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'Uma bola de 1 quilo cai e quica. Ao lado, a altura dela no tempo, com uma linha na altura que cada quique alcança.';
export const dica = 'Com e = 0,6 ela perde 40% da velocidade, mas 64% da altura. Encurte a batida: o impulso não muda, a força dispara.';
export const opcoes = { plano: true, altura: 2.8, alvo: [0.75, 0, 0.98], proporcao: 1.95 };

const G = 9.81, JANELA = 3, FRACAO = 0.7;
/** Voos até o fim da janela: [começo, duração, velocidade de saída]. O primeiro é a queda, contada a partir do alto. */
export function voos(h, e) {
  const queda = Math.sqrt((2 * h) / G), lista = []; let t = queda, v = e * G * queda;
  while (t < JANELA && v > 0.05) { lista.push([t, (2 * v) / G, v]); t += (2 * v) / G; v *= e; }
  return lista;
}
export function altura(t, h, e, lista = voos(h, e)) {
  if (t < Math.sqrt((2 * h) / G)) return h - (G * t * t) / 2;
  const voo = lista.find(([c, d]) => t >= c && t < c + d); if (!voo) return 0; const s = t - voo[0]; return voo[2] * s - (G * s * s) / 2;
}
export const batida = (h, e) => { const chega = Math.sqrt(2 * G * h); return { chega, sai: e * chega, impulso: (1 + e) * chega }; };

export default function (p) {
  const { COR } = p, R = 0.1, X = -0.75, em = grafico(p, { canto: [-0.15, 0, 0], largura: 2.3, altura: 2, xs: [0, JANELA], ys: [0, 2], nomes: ['3 s', 'altura'] });
  p.caixote(0.9, 0.4, 0.06, COR.risco).position.set(X, 0, -0.03); const bola = p.bola(R, COR.turquesa), curva = p.linha([], COR.turquesa, 3), hora = p.bola(0.035, COR.amarelo), topos = [0, 1, 2, 3].map((i) => ({ linha: p.linha([], i ? COR.laranja : COR.claro, 1.5, { tracejada: true }), nome: p.rotulo('', [0, 0, 0], i ? COR.laranja : COR.claro) }));
  const muda = { aoMudar: () => p.recomecar() }, e = p.faixa('Restituição e', { min: 0, max: 0.95, passo: 0.05, valor: 0.6, ...muda }), h = p.faixa('Altura', { min: 0.2, max: 2, passo: 0.1, valor: 1, unidade: 'm', ...muda }), d = p.faixa('Duração da batida', { min: 1, max: 20, passo: 1, valor: 5, unidade: 'ms', ...muda });
  const lv = p.leitura('Chega e sai a'), li = p.leitura('Impulso'), lf = p.leitura('Força média'); let t, lista;
  p.inicio(() => {
    t = 0; lista = voos(h.valor, e.valor); const b = batida(h.valor, e.valor); lv(`${br(b.chega, 2)} e ${br(b.sai, 2)} m/s`); li(`${br(b.impulso, 2)} N·s`); lf(`${br((1000 * b.impulso) / d.valor, 0)} N`);
    curva.pontos(Array.from({ length: 401 }, (_, i) => em((i * JANELA) / 400, altura((i * JANELA) / 400, h.valor, e.valor, lista))));
    topos.forEach(({ linha, nome }, i) => { const alto = h.valor * e.valor ** (2 * i), ve = alto > 0.12; linha.pontos(ve ? [[X - 0.3, 0.2, alto], [em(0, 0)[0], 0.2, alto]] : []); nome.visible = ve; nome.texto(`${br(100 * alto, 0)} cm`); nome.position.set(X - 0.52, 0, alto); });
  });
  p.quadro((_, dt) => { t += dt * FRACAO; if (t > JANELA + 0.4) t = 0; const z = altura(Math.min(t, JANELA), h.valor, e.valor, lista); bola.position.set(X, 0, z + R); hora.position.set(...em(t, z)); hora.position.y = -0.2; });
}
