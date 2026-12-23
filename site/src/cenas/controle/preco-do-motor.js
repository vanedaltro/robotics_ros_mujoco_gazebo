import { br } from '../palco.js';
import { grafico, ralear, repetir } from './_comum.js';

export const descricao = 'Dois carrinhos partem de 1 metro e voltam ao zero com LQR. O laranja paga caro pelo motor; o turquesa usa o preço que o leitor escolher.';
export const dica = 'O laranja é sempre R = 1 com peso zero na velocidade. Barateie o motor e veja quanto comando custa cada segundo ganho.';
export const opcoes = { proporcao: 1.4, camera: [0.47, -2.6, 1.05], alvo: [0.47, 0, 0.55] };

const H = 0.02, T = 5;

/** Ganho do carrinho p̈ = u a 50 Hz, com Q = diag(1, qv): repete a Riccati discreta até parar de mudar. */
export function lqr(qv, R) {
  let [a, b, c] = [1, 0, qv], K = [0, 0]; // P = [[a, b], [b, c]]
  const g0 = (H * H) / 2, g1 = H;
  for (let i = 0; i < 20000; i++) {
    const pg0 = a * g0 + b * g1, pg1 = b * g0 + c * g1, s = R + g0 * pg0 + g1 * pg1;
    const novo = [pg0 / s, (pg0 * H + pg1) / s];
    // P = Q + FᵀPF − (GᵀPF)ᵀK, com F = [[1, H], [0, 1]]
    [a, b, c] = [1 + a - pg0 * novo[0], a * H + b - pg0 * novo[1], qv + a * H * H + 2 * b * H + c - (pg0 * H + pg1) * novo[1]];
    const mudou = Math.abs(novo[0] - K[0]) + Math.abs(novo[1] - K[1]);
    K = novo;
    if (mudou < 1e-12) break;
  }
  return K;
}

export function simular(K) {
  let x = 1, v = 0, maior = 0, chegada = 0;
  const lista = [];
  for (let k = 0; k <= T / H; k++) {
    const u = -K[0] * x - K[1] * v;
    lista.push([x, u]); maior = Math.max(maior, Math.abs(u));
    x += H * v + (H * H * u) / 2; v += H * u;
    if (Math.abs(x) > 0.05) chegada = (k + 1) * H;
  }
  return { lista, maior, chegada };
}

export default function (p) {
  const { COR, THREE } = p;
  p.piso(6, 24);
  const carros = [[COR.turquesa, -0.25], [COR.laranja, 0.2]].map(([cor, y]) => {
    p.linha([[-0.2, y, 0.006], [1.2, y, 0.006]], COR.apagado, 2);
    const grupo = p.adicionar(new THREE.Group()), corpo = p.caixote(0.2, 0.15, 0.08, cor);
    corpo.position.z = 0.08;
    const rodas = [-0.06, 0.06].flatMap((x) => [-0.085, 0.085].map((d) => { const r = p.roda(0.035, 0.02, COR.claro); r.position.set(x, d, 0.035); return r; }));
    const seta = p.seta([0, 0, 0], [1, 0, 0], cor, 0.012);
    grupo.add(corpo, ...rodas, seta); grupo.position.y = y;
    return { grupo, rodas, seta };
  });
  p.linha([[0, -0.4, 0.008], [0, 0.35, 0.008]], COR.amarelo, 4); p.rotulo('meta', [0, -0.5, 0], COR.amarelo);
  const g = grafico(p, { em: [-0.35, 0.6, 0.42], largura: 1.7, altura: 0.7, t: [0, T], v: [-0.15, 1.05] });
  g.nivel(0, COR.amarelo);
  const curvas = [g.curva(COR.turquesa, 3), g.curva(COR.laranja, 2.5)], pontos = [g.marca(COR.turquesa, 0.022), g.marca(COR.laranja, 0.022)];
  p.rotulo('posição', [-0.15, 0.6, 1.2]); p.rotulo('5 s', [1.33, 0.6, 0.35]);

  const refazer = { aoMudar: () => p.recomecar() };
  const R = p.faixa('Preço do motor R', { min: 0.01, max: 1, passo: 0.01, valor: 0.1, ...refazer });
  const qv = p.faixa('Peso na velocidade', { min: 0, max: 3, passo: 0.1, valor: 0, ...refazer });
  const ganho = p.leitura('Ganho K'), comando = p.leitura('Maior comando'), chega = p.leitura('Entra em 5 cm após');
  const caro = simular(lqr(0, 1));
  let dados;
  p.inicio(() => {
    const K = lqr(qv.valor, R.valor), meu = simular(K);
    dados = [meu, caro];
    dados.forEach((d, i) => curvas[i].dados(ralear(d.lista, 2).map(([x], j) => [2 * j * H, x])));
    ganho(`[${K.map((k) => br(k, 2)).join('; ')}]`); comando(`${br(meu.maior, 2)} m/s²`); chega(meu.chegada < T ? `${br(meu.chegada, 2)} s` : 'mais de 5 s');
  });
  repetir(p, T, (t) => dados.forEach(({ lista }, i) => {
    const [x, u] = lista[Math.round(t / H)], { grupo, rodas, seta } = carros[i];
    grupo.position.x = x; rodas.forEach((r) => { r.rotation.y = x / 0.035; });
    seta.mover([0, 0, 0.17], [u * 0.08, 0, 0.17]); // 10 m/s² são 80 cm de seta
    pontos[i].em(t, x);
  }));
}
