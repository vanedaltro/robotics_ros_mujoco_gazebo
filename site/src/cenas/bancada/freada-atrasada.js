import { br } from '../palco.js';
import { baseDiferencial } from '../moveis/_comum.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'Dois robôs passam lado a lado pela linha em que o programa pede para parar. O transparente freia na hora, como na simulação. O laranja anda mais um pouco antes de frear. Atrás, a velocidade dos dois no tempo.';
export const dica = 'A faixa entre as duas curvas é o chão perdido no atraso. Dobre a velocidade: o pedaço do atraso dobra, e o da freada fica quatro vezes maior.';
export const opcoes = { camera: [0.4, -1.95, 1.3], alvo: [0.42, 0.15, 0.3], proporcao: 1.5 };

const LENTO = 0.5, ANTES = 0.6, PAUSA = 1.6, PREVISTA = 1; // a simulação do capítulo freia a 1 m/s²
/** Posição e velocidade t segundos depois do pedido. */
export function freada(t, v, atraso, a) { if (t < atraso) return [v * t, v]; const s = Math.min(t - atraso, v / a); return [v * atraso + v * s - (a * s * s) / 2, v - a * s]; }
export const distancia = (v, atraso, a) => v * atraso + (v * v) / (2 * a);

export default function (p) {
  const { COR } = p; p.piso(6, 24); const mini = (o) => { o.robo.scale.setScalar(0.5); return o; }, sim = mini(baseDiferencial(p, COR.turquesa, true)), real = mini(baseDiferencial(p, COR.laranja)), YS = 0.22, YR = -0.2, NARIZ = 0.105;
  p.linha([[0, -0.42, 0.004], [0, 0.42, 0.004]], COR.amarelo, 4); p.rotulo('pedido', [0, -0.52, 0], COR.amarelo); [0.5, 1].forEach((x) => { p.linha([[x, -0.42, 0.003], [x, -0.36, 0.003]], COR.claro, 2); p.rotulo(`${br(100 * x, 0)} cm`, [x, -0.52, 0], COR.apagado); });
  const em = grafico(p, { canto: [-0.35, 0.75, 0.3], largura: 1.7, altura: 0.6, xs: [-0.3, 1.9], ys: [0, 1.1], nomes: ['tempo', 'velocidade'] }), cs = p.linha([], COR.turquesa, 3), cr = p.linha([], COR.laranja, 3), hora = p.linha([], COR.claro, 1.5), vaoS = p.linha([], COR.turquesa, 4), vaoR = p.linha([], COR.laranja, 4);
  const muda = { aoMudar: () => p.recomecar() }, v = p.faixa('Velocidade', { min: 0.25, max: 1, passo: 0.05, valor: 1, unidade: 'm/s', ...muda }), atraso = p.faixa('Atraso', { min: 0, max: 200, passo: 5, valor: 120, unidade: 'ms', ...muda }), a = p.faixa('Freio de verdade', { min: 0.7, max: 1.5, passo: 0.05, valor: 1, unidade: 'm/s²', ...muda });
  const lp = p.leitura('Previsto'), lr = p.leitura('No chão'), le = p.leitura('Diferença'); let t;
  p.inicio(() => { t = -ANTES; const T = Array.from({ length: 111 }, (_, k) => -0.3 + 0.02 * k); cs.pontos(T.map((s) => em(s, freada(s, v.valor, 0, PREVISTA)[1]))); cr.pontos(T.map((s) => em(s, freada(s, v.valor, atraso.valor / 1000, a.valor)[1]))); });
  p.quadro((_, dt) => {
    const tau = atraso.valor / 1000, V = v.valor, fim = Math.max(tau + V / a.valor, V / PREVISTA); t += dt * LENTO; if (t > fim + PAUSA * LENTO) t = -ANTES;
    [[sim, YS, 0, PREVISTA, vaoS], [real, YR, tau, a.valor, vaoR]].forEach(([o, y, at, freio, vao]) => { const x = freada(t, V, at, freio)[0]; o.robo.position.set(x - NARIZ, y, 0); o.rodas.forEach((r) => { r.rotation.y = x / 0.05; }); vao.pontos(x > 0.01 ? [[0, y - 0.16, 0.01], [x, y - 0.16, 0.01]] : []); });
    const s = Math.max(-0.3, Math.min(1.9, t)); hora.pontos([em(s, 0), em(s, 1.1)]);
    const d0 = distancia(V, 0, PREVISTA), d1 = distancia(V, tau, a.valor); lp(`${br(100 * d0, 1)} cm`); lr(`${br(100 * d1, 1)} cm`); le(`${br(100 * (d1 - d0), 1)} cm`);
  });
}
