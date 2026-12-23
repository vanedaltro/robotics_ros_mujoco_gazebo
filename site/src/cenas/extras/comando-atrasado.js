import { br, limitar } from '../palco.js';

export const descricao = 'Um carrinho tenta parar no zero, mas o comando usa uma posição antiga, mostrada por um carrinho fantasma. O histórico da posição sobe atrás dele.';
export const dica = 'O fantasma laranja é a posição que gerou o comando de agora. Fique 10% acima e 10% abaixo do ganho limite. Cada ciclo de 20 ms passa cinco vezes mais devagar.';
export const opcoes = { camera: [0, -6.8, 3.1], alvo: [0, 0, 1.05] };

const H = 0.02, TETO = 40, LENTO = 5, GUARDA = 120, SUBIDA = 2.7;
export const limite = (d) => (2 * Math.sin(Math.PI / (4 * d + 2))) / H;
/** Um ciclo do laço do capítulo. fila guarda os comandos que ainda não chegaram. */
export function ciclo(y, fila, K) { fila.push(limitar(-K * y, -TETO, TETO)); return y + H * fila.shift(); }

export default function (p) {
  const { COR } = p;
  p.linha([[-3.2, 0, 0], [3.2, 0, 0]], COR.apagado, 3); p.linha([[0, 0, 0], [0, 0, SUBIDA]], COR.claro, 1.5, { tracejada: true }); p.rotulo('alvo: 0', [0, 0, SUBIDA + 0.14]);
  [-2, -1, 1, 2].forEach((x) => { p.linha([[x, 0, -0.06], [x, 0, 0.06]], COR.apagado, 2); p.rotulo(String(x).replace('-', '−'), [x, -0.45, 0]); });
  const carro = p.caixote(0.34, 0.26, 0.18, COR.turquesa), fantasma = p.caixote(0.34, 0.26, 0.18, COR.laranja), curva = p.linha([], COR.turquesa, 3), seta = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.03);
  Object.assign(fantasma.material, { transparent: true, opacity: 0.45 }); const nome = p.rotulo('o que o comando viu', [0, 0, 0], COR.laranja);
  const K = p.faixa('Ganho K', { min: 2, max: 60, passo: 1, valor: 24, unidade: '1/s', aoMudar: () => p.recomecar() });
  const atraso = p.faixa('Atraso', { min: 0, max: 4, passo: 1, valor: 3, casas: 0, unidade: 'ciclos', aoMudar: () => p.recomecar() });
  const teto = p.leitura('Ganho limite'), maior = p.leitura('Maior |y| recente'), tempo = p.leitura('Tempo do robô');
  let historico, fila, resto, k;

  p.inicio(() => { historico = [1]; fila = Array(atraso.valor).fill(0); resto = 0; k = 0; teto(`${br(limite(atraso.valor), 2)} 1/s`); });
  p.fisica(0.01, (h) => {
    if ((resto += h) < H * LENTO - 1e-6) return;
    resto = 0; k++; historico.push(ciclo(historico.at(-1), fila, K.valor)); if (historico.length > GUARDA) historico.shift();
  });
  p.quadro(() => {
    // Entre dois ciclos o carrinho anda em linha reta, como manda o comando constante.
    const n = historico.length, s = resto / (H * LENTO), y = historico[n - 1], antes = historico[n - 2] ?? y, agora = antes + (y - antes) * s;
    const visto = historico[n - 2 - atraso.valor];
    carro.position.set(agora, 0, 0.12); fantasma.visible = nome.visible = visto !== undefined; const f = visto ?? 0;
    fantasma.position.set(f, -0.32, 0.12); nome.position.set(limitar(f, -2.3, 2.3), -0.85, 0);
    seta.mover([agora, -0.05, 0.32], [agora + (y - antes) * 1.2, -0.05, 0.32]);
    curva.pontos(historico.slice(0, -1).map((v, i) => [v, 0.02, 0.25 + ((n - 2 - i + s) * (SUBIDA - 0.25)) / GUARDA]).concat([[agora, 0.02, 0.25]]));
    maior(br(Math.max(...historico.slice(-50).map(Math.abs)), 3)); tempo(`${br(k * H, 2)} s`);
  });
}
