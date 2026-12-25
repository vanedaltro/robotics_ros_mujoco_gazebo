import { br } from '../palco.js';
import { braco2R, circulo, radianos } from './_comum.js';

export const descricao = 'Um braço de dois elos em um plano vertical. Uma coroa mostra até onde a ponta chega, e dois arcos mostram por onde ela anda se só uma das juntas girar.';
export const dica = 'O segundo elo aponta para a + b, não para b. Encurte o segundo elo e veja o furo aparecer no meio do alcance.';
export const opcoes = { plano: true, altura: 1.45, alvo: [0, 0, 0], proporcao: 1.15 };
export const estatica = true;

const L1 = 0.3;
export function ponta(a, b, l2) { const c = [L1 * Math.cos(a), L1 * Math.sin(a)]; return [c, [c[0] + l2 * Math.cos(a + b), c[1] + l2 * Math.sin(a + b)]]; }

export default function (p) {
  const { COR } = p, emPe = (ps, x = 0, z = 0, y = 0.2) => ps.map(([a, b]) => [x + a, y, z + b]);
  const borda = p.linha([], COR.claro, 2), furo = p.linha([], COR.claro, 2), doOmbro = p.linha([], COR.azul, 2, { tracejada: true }), doCotovelo = p.linha([], COR.laranja, 2, { tracejada: true });
  p.linha([[-0.68, 0.2, 0], [0.68, 0.2, 0]], COR.risco, 1.5);
  const braco = braco2R(p, COR.turquesa, L1, 1, { espessura: 0.045 }), segundo = braco.children[0].children[2], barra = segundo.children[0]; braco.rotation.x = Math.PI / 2;
  const mao = p.bola(0.025, COR.amarelo), nome = p.rotulo('ponta', [0, 0, 0], COR.amarelo), prolonga = p.linha([], COR.apagado, 2, { tracejada: true });
  const muda = { aoMudar: atualizar };
  const a = p.faixa('Ombro a', { min: -180, max: 180, passo: 5, valor: 30, unidade: '°', ...muda }), b = p.faixa('Cotovelo b', { min: -180, max: 180, passo: 5, valor: 60, unidade: '°', ...muda }), l2 = p.faixa('Segundo elo', { min: 0.1, max: 0.3, passo: 0.05, valor: 0.3, unidade: 'm', ...muda });
  const lp = p.leitura('Ponta'), lr = p.leitura('O 2º elo aponta para'), ld = p.leitura('Do ombro à ponta');

  function atualizar() {
    const A = radianos(a.valor), B = radianos(b.valor), l = l2.valor, [c, f] = ponta(A, B, l), d = Math.hypot(...f);
    braco.postura(A, B); barra.scale.x = l; barra.position.x = l / 2;
    borda.pontos(emPe(circulo(L1 + l))); furo.pontos(L1 - l > 1e-9 ? emPe(circulo(L1 - l)) : []);
    doOmbro.pontos(d > 1e-6 ? emPe(circulo(d)) : []); doCotovelo.pontos(emPe(circulo(l), c[0], c[1]));
    prolonga.pontos([[c[0], 0.1, c[1]], [c[0] + 0.16 * Math.cos(A), 0.1, c[1] + 0.16 * Math.sin(A)]]);
    mao.position.set(f[0], -0.1, f[1]); nome.position.set(f[0], -0.1, f[1] + 0.06);
    const total = ((((a.valor + b.valor + 180) % 360) + 360) % 360) - 180;
    lp(`(${br(f[0], 3)}; ${br(f[1], 3)}) m`); lr(`${br(total === -180 ? 180 : total, 0)}°`); ld(`${br(d, 3)} m`); p.desenhar();
  }
  atualizar();
}
