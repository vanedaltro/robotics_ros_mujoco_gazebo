import { br } from '../palco.js';
import { superficie } from '../estimacao/_comum.js';
import { coeficientesRejeita } from './_filtros.js';

export const descricao = 'Uma lona sobre o plano dos números complexos. Dois pregos a prendem no chão, em cima de um círculo, e dois mastros logo atrás a levantam. Uma linha clara mostra a altura da lona sobre o círculo.';
export const dica = 'Mude o tremor e o prego anda pela borda. Aproxime o mastro da borda: o buraco na linha clara fica mais estreito, e o resto volta a ficar plano.';
export const opcoes = { camera: [1.6, -3.9, 3.1], alvo: [0, 0, 0.35], proporcao: 1.4 };
export const estatica = true;

const FS = 1000, G = 91, LADO = 1.35, TETO = 1.9, ESC = 0.62;

export default function (p) {
  const { COR } = p;
  const lona = superficie(p, { nx: G, ny: G, x: [-LADO, LADO], y: [-LADO, LADO], extra: { transparent: true, opacity: 0.82 } });
  const borda = p.linha([], COR.claro, 5), chao = p.linha(Array.from({ length: 97 }, (_, i) => [Math.cos((i * Math.PI) / 48), Math.sin((i * Math.PI) / 48), 0]), COR.apagado, 1.5);
  const pregos = [1, -1].map(() => p.bola(0.05, COR.laranja)), mastros = [1, -1].map(() => p.linha([], COR.vermelho, 3));
  const nome = p.rotulo('prego', [0, 0, 0], COR.laranja); p.rotulo('0 Hz', [1.22, 0, 0.72], COR.claro); p.rotulo('500 Hz', [-1.25, 0, 0.72], COR.claro);
  const hz = p.faixa('Tremor a tirar', { min: 30, max: 400, passo: 1, valor: 150, unidade: 'Hz', aoMudar: mostrar }), raio = p.faixa('Raio do mastro', { min: 0.6, max: 0.98, passo: 0.01, valor: 0.85, aoMudar: mostrar });
  const lg = p.leitura('Ganho no tremor'), lv = p.leitura('Ganho 20 Hz ao lado'), ll = p.leitura('Largura do buraco');

  function mostrar() {
    const [b, a] = coeficientesRejeita(hz.valor, raio.valor);
    // |H(z)| = |b0 z² + b1 z + b2| / |z² + a1 z + a2|
    const H = (x, y) => { const re = x * x - y * y, im = 2 * x * y; return Math.hypot(b[0] * re + b[1] * x + b[2], b[0] * im + b[1] * y) / Math.max(1e-6, Math.hypot(re + a[0] * x + a[1], im + a[0] * y)); };
    const naBorda = (f) => { const w = (2 * Math.PI * f) / FS; return H(Math.cos(w), Math.sin(w)); };
    lona.atualizar((i, j) => { const h = Math.min(TETO, H(-LADO + (2 * LADO * i) / (G - 1), -LADO + (2 * LADO * j) / (G - 1))); return [h * ESC, 0.15 + h * 0.4]; });
    borda.pontos(Array.from({ length: 361 }, (_, i) => { const f = (FS * i) / 360, w = (2 * Math.PI * f) / FS; return [Math.cos(w), Math.sin(w), Math.min(TETO, naBorda(f)) * ESC + 0.015]; }));
    const w = (2 * Math.PI * hz.valor) / FS;
    [1, -1].forEach((s, i) => { pregos[i].position.set(Math.cos(w), s * Math.sin(w), 0.02); mastros[i].pontos([[raio.valor * Math.cos(w), s * raio.valor * Math.sin(w), 0], [raio.valor * Math.cos(w), s * raio.valor * Math.sin(w), TETO * ESC + 0.12]]); });
    nome.position.set(1.2 * Math.cos(w), -1.2 * Math.sin(w), 0.05);
    lg(br(naBorda(hz.valor), 2)); lv(br(naBorda(hz.valor + 20), 2)); ll(`${br(((1 - raio.valor) * FS) / Math.PI, 0)} Hz`); chao.visible = true; p.desenhar();
  }
  mostrar();
}
