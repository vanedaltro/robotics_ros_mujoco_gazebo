import { br, limitar, rk4 } from '../palco.js';
import { montarDrone, rastro } from './_comum.js';

export const descricao = 'O drone do projeto sai do chão e entra num círculo a 1 m de altura. A linha laranja é o futuro que o MPC enxerga naquele instante: quanto mais passos, mais longe ela vai.';
export const dica = 'Comece com 3 passos e compare com 12. Depois passe para 24 e veja que quase nada muda. Com 3 passos, tente curar a miopia baixando o preço da aceleração.';
export const opcoes = { camera: [1.6, -1.6, 1.55], alvo: [0, 0.5, 0.62], proporcao: 1.35 };

const M = 1.2, G = 9.81, I = [0.02, 0.02, 0.04], D = 0.2, C = 0.015, PASSO = 0.05, LIMITE = 3;

/** MPC da altura: devolve as acelerações planejadas, com |a| ≤ 3 m/s², por descida em cada coordenada. */
export function criarMpc(N, preco) {
  const efeito = (i, j) => (j > i ? [0, 0] : [PASSO * PASSO * (i - j + 0.5), PASSO]);
  const H = Array.from({ length: N }, (_, a) => Array.from({ length: N }, (_, b) => {
    let soma = a === b ? preco : 0;
    for (let i = Math.max(a, b); i < N; i++) { const [za, va] = efeito(i, a), [zb, vb] = efeito(i, b); soma += 15 * za * zb + 2 * va * vb; }
    return soma;
  }));
  let u = Array(N).fill(0);
  return (z, v, altura) => {
    const b = u.map((_, j) => { let soma = 0; for (let i = j; i < N; i++) { const [ez, ev] = efeito(i, j); soma += 15 * ez * (z + PASSO * (i + 1) * v - altura) + 2 * ev * v; } return soma; });
    u = [...u.slice(1), u[N - 1]];
    for (let volta = 0; volta < 300; volta++) {
      let maior = 0;
      for (let j = 0; j < N; j++) {
        let r = b[j]; for (let k = 0; k < N; k++) if (k !== j) r += H[j][k] * u[k];
        const novo = limitar(-r / H[j][j], -LIMITE, LIMITE); maior = Math.max(maior, Math.abs(novo - u[j])); u[j] = novo;
      }
      if (maior < 1e-7) break;
    }
    return u;
  };
}

function planta(x, [T, ...tau]) {
  const [, , , vx, vy, vz, a, b, c, p, q, r] = x, [sa, ca, sb, cb, sc, cc] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)], f = T / M, guinada = (sa * q + ca * r) / cb;
  return [vx, vy, vz, f * (cc * sb * ca + sc * sa), f * (sc * sb * ca - cc * sa), f * cb * ca - G, p + sb * guinada, ca * q - sa * r, guinada,
    (tau[0] - (I[2] - I[1]) * q * r) / I[0], (tau[1] - (I[0] - I[2]) * r * p) / I[1], (tau[2] - (I[1] - I[0]) * p * q) / I[2]];
}
/** Empuxos dos quatro rotores para o comando pedido, cortados entre 0 e 6 N, e o comando que sobra. */
function rotores([T, tx, ty, tz]) {
  const f = [T / 4 - ty / (2 * D) + tz / (4 * C), T / 4 + tx / (2 * D) - tz / (4 * C), T / 4 + ty / (2 * D) + tz / (4 * C), T / 4 - tx / (2 * D) - tz / (4 * C)].map((v) => limitar(v, 0, 6));
  return { f, comando: [f[0] + f[1] + f[2] + f[3], D * (f[1] - f[3]), D * (f[2] - f[0]), C * (f[0] - f[1] + f[2] - f[3])] };
}
export const alvoEm = (t) => [0.55 * Math.sin(0.7 * t), 0.55 * (1 - Math.cos(0.7 * t)), 1];

/** O mesmo voo do capítulo, um passo de 10 ms por chamada. */
export function criarVoo(N, preco, h = 0.01) {
  const decidir = criarMpc(N, preco), s = { x: Array(12).fill(0), k: 0, plano: [], f: [0, 0, 0, 0] };
  s.passo = () => {
    const { x, k } = s, t = k * h, alvo = alvoEm(t), c = Math.cos(0.7 * t), n = Math.sin(0.7 * t);
    if (k % 5 === 0) s.plano = [...decidir(x[2], x[5], 1)];
    s.erro = Math.hypot(x[0] - alvo[0], x[1] - alvo[1], x[2] - alvo[2]);
    const ax = -0.2695 * n + 3 * (alvo[0] - x[0]) + 2.8 * (0.385 * c - x[3]), ay = 0.2695 * c + 3 * (alvo[1] - x[1]) + 2.8 * (0.385 * n - x[4]);
    const ang = [-ay / G, ax / G, 0].map((v) => limitar(v, -0.3, 0.3)), tau = ang.map((v, i) => I[i] * (90 * (v - x[6 + i]) - 17 * x[9 + i]));
    const r = rotores([(M * (G + s.plano[0])) / (Math.cos(x[6]) * Math.cos(x[7])), ...tau]);
    s.f = r.f; s.x = rk4((e) => planta(e, r.comando), x, h); s.k++;
  };
  return s;
}

export default function (p) {
  const { COR } = p;
  const drone = montarDrone(p, 0.17), chao = p.piso(3, 12); chao.position.set(0, 0.55, -0.03);
  p.linha(Array.from({ length: 65 }, (_, i) => alvoEm((i * 2 * Math.PI) / 64 / 0.7)), COR.apagado, 2, { tracejada: true });
  const futuro = p.linha([], COR.laranja, 4), ponta = p.bola(0.025, COR.laranja), caminho = rastro(p, COR.turquesa, 260, 3), alvo = p.bola(0.022, COR.claro);
  const nome = p.rotulo('', [0, 0, 0], COR.laranja);
  const passos = p.faixa('Horizonte', { min: 1, max: 24, passo: 1, valor: 3, unidade: 'passos', casas: 0, aoMudar: () => p.recomecar() });
  const preco = p.escolha('Preço da aceleração', [['0.08', '0,08, o do capítulo'], ['0.001', '0,001, quase de graça']], { aoMudar: () => p.recomecar() });
  const la = p.leitura('Altura'), lc = p.leitura('Chegou a 99 cm'), le = p.leitura('RMSE após 2 s');
  let voo, soma, chegou, folga;

  p.inicio(() => { voo = criarVoo(passos.valor, Number(preco.valor)); soma = 0; chegou = null; folga = 0; caminho.limpar(); });
  p.fisica(0.01, (h) => {
    if (voo.k >= 1000) { if ((folga += h) > 1.5) p.recomecar(); return; }
    voo.passo();
    if (voo.k > 200) soma += voo.erro ** 2;
    if (chegou === null && voo.x[2] > 0.99) chegou = voo.k * 0.01;
    caminho.marcar(voo.x.slice(0, 3));
  });
  p.quadro((_, dt) => {
    const { x, k, plano, f } = voo, t = k * 0.01;
    drone.grupo.position.set(x[0], x[1], x[2]); drone.grupo.rotation.order = 'ZYX'; drone.grupo.rotation.set(x[6], x[7], x[8]); drone.girar(dt, f.map((v) => 542 * Math.sqrt(v / 2.943)));
    alvo.position.set(...alvoEm(t));
    let z = x[2], v = x[5]; const base = alvoEm(t);
    const pontos = [[x[0], x[1], x[2]]];
    plano.forEach((a, i) => { z += PASSO * v + (PASSO * PASSO * a) / 2; v += PASSO * a; const q = alvoEm(t + PASSO * (i + 1)); pontos.push([x[0] + q[0] - base[0], x[1] + q[1] - base[1], z]); });
    futuro.pontos(pontos); const fim = pontos.at(-1); ponta.position.set(...fim); nome.texto(`enxerga ${br(passos.valor * PASSO, 2)} s`); nome.position.set(fim[0], fim[1], fim[2] + 0.16);
    la(`${br(100 * x[2], 1)} cm`); lc(chegou === null ? (k >= 1000 ? 'não em 10 s' : 'ainda não') : `em ${br(chegou, 1)} s`); le(k > 200 ? `${br(1000 * Math.sqrt(soma / (k - 200)), 1)} mm` : 'a partir de 2 s');
  });
}
