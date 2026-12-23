import { br, rk4 } from '../palco.js';
import { braco2R, grafico } from './_comum.js';

export const descricao = 'Dois braços de dois elos são soltos do mesmo ponto. Um usa o modelo completo e o outro esquece o termo h ou parte com um desvio mínimo. Um gráfico mostra a energia dos dois.';
export const dica = 'Turquesa é o modelo completo. Troque o laranja pelo gêmeo, que larga 0,001 rad ao lado, e solte de 2,5 rad: a energia dos dois não muda, mas em segundos cada um vai para um canto.';
export const opcoes = { proporcao: 1.45, camera: [1.1, -7.8, 0.4], alvo: [1.1, 0, -0.1] };

const G = 9.81, B0 = -0.34, JANELA = 12;

export function derivada(comH) {
  return ([a, b, va, vb]) => {
    const c = Math.cos(b), s = comH ? Math.sin(b) : 0, m12 = 1 + c, m11 = 3 + 2 * c;
    const r1 = -s * (-2 * va * vb - vb * vb) - G * (2 * Math.sin(a) + Math.sin(a + b));
    const r2 = -s * va * va - G * Math.sin(a + b);
    const det = m11 - m12 * m12;
    return [va, vb, (r1 - m12 * r2) / det, (m11 * r2 - m12 * r1) / det];
  };
}
export function energia([a, b, va, vb]) {
  const c = Math.cos(b);
  return ((3 + 2 * c) * va * va + 2 * (1 + c) * va * vb + vb * vb) / 2 - G * (2 * Math.cos(a) + Math.cos(a + b)) + 3 * G;
}

export default function (p) {
  const { COR } = p;
  p.bola(0.09, COR.claro);
  const lados = [[COR.turquesa, 1, 0], [COR.laranja, 0.65, 0.14]].map(([cor, opacidade, y]) => {
    const braco = braco2R(p, cor, 1, 1, { espessura: 0.09, opacidade }), rastro = p.linha([], cor, 1.5);
    braco.rotation.x = Math.PI / 2; braco.position.y = y;
    return { braco, rastro, y, x: [0, 0, 0, 0], pontos: [], energias: [] };
  });
  const g = grafico(p, { em: [2.5, 0, -1.1], largura: 2.2, altura: 2.2, t: [0, JANELA], v: [0, 1] });
  const curvas = [g.curva(COR.turquesa, 4), g.curva(COR.laranja, 2.5)];
  p.rotulo('energia total', [3.75, 0, 1.3]); p.rotulo('12 s', [4.6, 0, -1.3]);
  const teto = p.rotulo('', [2.5, 0, 1.3]);

  let gemeo = false, proximo, relogio;
  const largada = p.faixa('Largada do ombro', { min: 0.3, max: 3, passo: 0.01, valor: 0.87, unidade: 'rad', aoMudar: () => p.recomecar() });
  p.botao('Laranja: gêmeo a 0,001 rad', (b) => { gemeo = !gemeo; b.textContent = gemeo ? 'Laranja: sem o termo h' : 'Laranja: gêmeo a 0,001 rad'; p.recomecar(); }, { destaque: true });
  const completa = p.leitura('Energia, modelo completo'), outra = p.leitura('Energia, laranja');

  p.inicio(() => {
    proximo = relogio = 0;
    lados.forEach((l, i) => { l.x = [largada.valor + (gemeo && i ? 0.001 : 0), B0, 0, 0]; l.pontos = []; l.energias = []; });
    const e = energia(lados[0].x);
    g.v = [0, 1.6 * e]; teto.texto(`${br(1.6 * e, 0)} J`);
  });
  p.fisica(0.002, (h) => {
    relogio += h;
    lados.forEach((l, i) => { l.x = rk4(derivada(i === 0 || gemeo), l.x, h); });
    if (relogio < proximo) return;
    proximo += 0.03;
    for (const l of lados) {
      const [a, b] = l.x;
      l.pontos.push([Math.sin(a) + Math.sin(a + b), l.y, -Math.cos(a) - Math.cos(a + b)]);
      if (l.pontos.length > 60) l.pontos.shift();
      if (relogio < JANELA) l.energias.push([relogio, energia(l.x)]);
    }
  });
  p.quadro(() => {
    lados.forEach((l, i) => {
      // O zero do capítulo é a vertical de baixo; o do desenho, a horizontal.
      l.braco.postura(l.x[0] - Math.PI / 2, l.x[1]);
      l.rastro.pontos(l.pontos); curvas[i].dados(l.energias);
    });
    completa(`${br(energia(lados[0].x), 3)} J`); outra(`${br(energia(lados[1].x), 3)} J`);
  });
}
