import { br } from '../palco.js';
import { grafico } from './_comum.js';
import { amostrar, pintura } from '../matematica/_comum.js';

export const descricao = 'Em cima, um decaimento e o mesmo decaimento multiplicado pela exponencial de menos s t, com a área pintada. Embaixo, essa área anotada para cada valor de s. Perto de menos a, ela dispara.';
export const dica = 'Mova o s: cada posição dá uma área, e as áreas formam a curva de baixo. Agora leve o s para perto de −a. O filtro para de esquecer, a área explode, e ali mora o polo.';
export const opcoes = { plano: true, altura: 6.6, alvo: [0, 0, 0] };
export const estatica = true;

export default function (p) {
  const { COR } = p;
  const cima = grafico(p, { canto: [-4.4, 0, 0.55], largura: 8.6, altura: 2.2, xs: [0, 5], ys: [0, 1.15], nomes: [] });
  const baixo = grafico(p, { canto: [-4.4, 0, -2.6], largura: 8.6, altura: 2.2, xs: [-3, 4], ys: [0, 3], nomes: [] });
  for (let t = 1; t <= 5; t++) p.rotulo(`${t} s`, [cima(t, 0)[0], 0, 0.33]); for (let s = -3; s <= 4; s++) p.rotulo(String(s).replace('-', '−'), [baixo(s, 0)[0], 0, -2.85]);
  for (const [nome, em, x, y] of [['cinza: f(t)   turquesa: f(t)·e^(−st)', cima, 5, 1.1], ['F(s) = área, para cada s', baixo, 4, 2.8]]) p.rotulo(nome, em(x, y)).center.x = 1;
  const f = p.linha([], COR.apagado, 3), produto = p.linha([], COR.turquesa, 4), area = pintura(p, COR.turquesa);
  const F = p.linha([], COR.claro, 3), polo = p.linha([], COR.vermelho, 4, { tracejada: true }), nome = p.rotulo('polo em −a', [0, 0, 0], COR.vermelho), marca = p.bola(0.12, COR.laranja), prumo = p.linha([], COR.laranja, 2);

  const s = p.faixa('s', { min: -2.9, max: 4, passo: 0.1, valor: 1, aoMudar: atualizar }), a = p.faixa('Rapidez a do decaimento', { min: 0.5, max: 3, passo: 0.5, valor: 2, unidade: '1/s', aoMudar: atualizar });
  const lerA = p.leitura('Área = 1/(s + a)'), lerD = p.leitura('Distância até o polo');

  function atualizar() {
    const A = a.valor, S = s.valor, d = S + A, vale = d > 0.05, y = (t) => Math.exp(-d * t);
    f.pontos(amostrar(0, 5, 80, (t) => cima(t, Math.exp(-A * t))));
    const ps = amostrar(0, 5, 160, (t) => cima(t, y(t))); produto.pontos(ps); area.mostrar(ps.map(([x, , z]) => [x, cima(0, 0)[2], z]));
    produto.material.color.set(vale ? COR.turquesa : COR.vermelho); area.material.color.set(vale ? COR.turquesa : COR.vermelho);
    F.pontos(amostrar(-A + 1 / 3, 4, 120, (u) => baixo(u, 1 / (u + A))));
    const [x, , z0] = baixo(-A, 0), z1 = baixo(-A, 3)[2]; polo.pontos([[x, 0.1, z0], [x, 0.1, z1]]); nome.position.set(x + (A > 2.5 ? 1.1 : 0), 0, z1 + 0.15);
    marca.visible = vale; const q = baixo(S, vale ? 1 / d : 0); marca.position.set(...q); prumo.pontos(vale ? [baixo(S, 0), q] : []);
    lerA(vale ? br(1 / d, 3) : 'infinita'); lerD(vale ? br(d, 1) : 'passou do polo');
    p.desenhar();
  }
  atualizar();
}
