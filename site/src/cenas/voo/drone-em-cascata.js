import { br, limitar } from '../palco.js';
import { GRAU, montarDrone, rastro } from './_comum.js';
import { misturar, repartir } from './mistura-do-drone.js';

export const descricao = 'Um drone voa até um alvo com uma malha de posição por fora e uma de atitude por dentro. A seta mostra o empuxo, que inclina junto com o corpo.';
export const dica = 'Ele inclina para ir e inclina ao contrário para frear. Suba os polos da posição até perto dos −10 da atitude, ou ponha carga e veja o drone parar abaixo do alvo.';
export const opcoes = { camera: [1.15, -2.7, 1.25], alvo: [0.4, 0, 0.05] };

const M = 1.2, G = 9.81, I = [0.02, 0.02, 0.04], CHAO = -1;
const ALVOS = [[0, 0, 0], [1, 0.8, 0.35], [-0.2, 0.9, -0.3], [1.1, -0.2, 0.1]];

/** Um passo do simulador do capítulo. x: posição, velocidade, ângulos e giro (12 números). */
export function passo(x, alvo, polo, carga, h) {
  const [phi, theta] = [x[6], x[7]], a = [0, 1, 2].map((i) => -polo * polo * (x[i] - alvo[i]) - 2 * polo * x[3 + i]);
  a[0] = limitar(a[0], -3, 3); a[1] = limitar(a[1], -3, 3);
  const pedido = [-a[1] / G, a[0] / G, 0], torque = [0, 1, 2].map((i) => I[i] * (100 * (pedido[i] - x[6 + i]) - 20 * x[9 + i]));
  const [T, ...tau] = misturar(repartir(M * G + M * a[2], ...torque).map((f) => limitar(f, 0, 6)));
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(phi), Math.sin(phi), Math.cos(theta), Math.sin(theta), Math.cos(x[8]), Math.sin(x[8])];
  const teto = [cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx], [p, q, r] = x.slice(9), guinada = (sx * q + cx * r) / cy;
  const m = M * (1 + carga);
  const d = [x[3], x[4], x[5], (teto[0] * T) / m, (teto[1] * T) / m, (teto[2] * T) / m - G, p + sy * guinada, cx * q - sx * r, guinada,
    (tau[0] - q * r * (I[2] - I[1])) / I[0], (tau[1] - p * r * (I[0] - I[2])) / I[1], (tau[2] - p * q * (I[1] - I[0])) / I[2]];
  return { x: x.map((v, i) => v + h * d[i]), T, teto };
}

export default function (p) {
  const { COR } = p;
  p.piso(8, 32).position.z = CHAO;
  const drone = montarDrone(p), caminho = rastro(p, COR.turquesa);
  drone.grupo.rotation.order = 'ZYX';
  const alvo = p.bola(0.045, COR.laranja), nomeAlvo = p.rotulo('alvo', [0, 0, 0], COR.laranja), empuxo = p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.014);
  const sombra = p.linha([], COR.apagado, 1.5, { tracejada: true });
  const polo = p.faixa('Rapidez da posição', { min: 1, max: 10, passo: 0.5, valor: 2, unidade: '1/s' });
  const carga = p.faixa('Carga extra', { min: 0, max: 30, passo: 5, valor: 0, unidade: '%' });
  p.botao('Mudar o alvo', () => { qual = (qual + 1) % ALVOS.length; }, { destaque: true });
  const distancia = p.leitura('Distância'), altura = p.leitura('Erro de altura'), arfagem = p.leitura('Arfagem');
  let x, qual, T, teto;

  p.inicio(() => { x = Array(12).fill(0); x[0] = 1; x[2] = -0.5; qual = 0; T = M * G; teto = [0, 0, 1]; caminho.limpar(); });
  p.fisica(0.002, (h) => {
    if (x[2] < CHAO + 0.05) return;
    ({ x, T, teto } = passo(x, ALVOS[qual], polo.valor, carga.valor / 100, h));
  });
  p.quadro((_, dt) => {
    const [a, b, c] = x, A = ALVOS[qual], k = (0.45 * T) / (M * G);
    drone.grupo.position.set(a, b, c); drone.grupo.rotation.set(x[6], x[7], x[8]); drone.girar(dt);
    empuxo.mover([a, b, c], [a + k * teto[0], b + k * teto[1], c + k * teto[2]]);
    alvo.position.set(...A); nomeAlvo.position.set(A[0], A[1], A[2] - 0.13);
    sombra.pontos([[a, b, c], [a, b, CHAO]]); caminho.marcar([a, b, c]);
    distancia(`${br(Math.hypot(a - A[0], b - A[1], c - A[2]), 2)} m`); altura(`${br(c - A[2], 2)} m`); arfagem(`${br(x[7] / GRAU, 1)}°`);
  });
}
