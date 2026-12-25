import { br } from '../palco.js';

export const descricao = 'Vistos de cima, dois quadrados de 4 metros: um no sentido horário e outro no anti-horário. O pontilhado é o caminho que o programa acha que fez; a linha cheia é o que aconteceu no chão.';
export const dica = 'Zere a bitola e mexa só nas rodas. Depois faça o contrário. Compare para onde vai o ponto final em cada sentido: é assim que se descobre o culpado.';
export const opcoes = { plano: true, altura: 7.4, alvo: [0, 0, 2], proporcao: 1.7 };
export const estatica = true;

/** O quadrado do capítulo: o programa usa 50 mm de raio e 300 mm de bitola; o chão usa os valores reais. */
export function quadrado(sentido, raioE, raioD, bitola) {
  let x = 0, y = 0, rumo = 0; const pontos = [[0, 0]];
  for (let lado = 0; lado < 4; lado++) for (const [avanco, giro, partes] of [[4, 0, 80], [0, (sentido * Math.PI) / 2, 20]]) {
    const e = (((avanco - (0.3 * giro) / 2) / 0.05) / partes) * raioE, d = (((avanco + (0.3 * giro) / 2) / 0.05) / partes) * raioD, dpsi = (d - e) / bitola, m = dpsi / 2, ds = ((d + e) / 2) * (Math.abs(m) < 1e-12 ? 1 : Math.sin(m) / m);
    for (let k = 0; k < partes; k++) { x += ds * Math.cos(rumo + m); y += ds * Math.sin(rumo + m); rumo += dpsi; pontos.push([x, y]); }
  }
  return pontos;
}

export default function (p) {
  const { COR } = p, casos = [[-1, -4.6, 4, 'horário'], [1, 1.1, 0, 'anti-horário']].map(([s, x0, z0, nome]) => {
    p.linha([[0, 0], [4, 0], [4, 4 * s], [0, 4 * s], [0, 0]].map(([x, y]) => [x0 + x, 0, z0 + y]), COR.apagado, 2, { tracejada: true }); p.rotulo(nome, [x0 + 2, 0, 2]);
    const largada = p.bola(0.1, COR.claro); largada.position.set(x0, -0.3, z0); const fim = p.bola(0.13, COR.laranja); return { s, x0, z0, fim, linha: p.linha([], COR.turquesa, 3.5), vao: p.linha([], COR.laranja, 3) };
  });
  const rodas = p.faixa('Roda direita maior', { min: -0.5, max: 0.5, passo: 0.1, valor: 0.4, unidade: 'mm', aoMudar: mostrar }), bitola = p.faixa('Bitola real maior', { min: -6, max: 6, passo: 0.5, valor: 2, unidade: 'mm', aoMudar: mostrar }), lh = p.leitura('Erro no horário'), la = p.leitura('Erro no anti-horário');
  function mostrar() {
    const dr = rodas.valor / 2000; casos.forEach(({ s, x0, z0, fim, linha, vao }, i) => {
      const q = quadrado(s, 0.05 - dr, 0.05 + dr, 0.3 + bitola.valor / 1000), [x, y] = q.at(-1); linha.pontos(q.filter((_, k) => k % 4 === 0).map(([a, b]) => [x0 + a, 0, z0 + b])); fim.position.set(x0 + x, -0.4, z0 + y); vao.pontos([[x0, -0.2, z0], [x0 + x, -0.2, z0 + y]]); [lh, la][i](`${br(100 * Math.hypot(x, y), 0)} cm`);
    }); p.desenhar();
  }
  mostrar();
}
