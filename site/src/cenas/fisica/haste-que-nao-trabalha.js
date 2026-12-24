import { br, rk4 } from '../palco.js';
import { graus, rad } from './_comum.js';

export const descricao = 'Um pêndulo balança com duas setas na bola: a gravidade, sempre para baixo, e a tração, sempre ao longo da haste. A seta de velocidade é sempre perpendicular à tração.';
export const dica = 'A tração muda o tempo todo e fica maior embaixo. Mas ela está sempre a 90° da velocidade: segura a bola sem nunca acelerar nem frear.';
export const opcoes = { camera: [0, -3.5, -0.3], alvo: [0, 0, -0.72], proporcao: 1.35 };

const G = 9.81, M = 2, HASTE = 1, K = 0.017;
export const tracao = (th, w) => M * G * Math.cos(th) + M * HASTE * w * w;

export default function (p) {
  const { COR } = p, pino = p.roda(0.04, 0.2, COR.claro), bola = p.bola(0.09, COR.claro), haste = p.linha([], COR.claro, 4);
  const arco = p.linha([], COR.risco, 1.5, { tracejada: true });
  const sT = p.seta([0, 0, 0], [0, 0, 1], COR.amarelo, 0.022), sG = p.seta([0, 0, 0], [0, 0, -1], COR.azul, 0.022), sV = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.022);
  const nT = p.rotulo('tração', [0, 0, 0], COR.amarelo), nG = p.rotulo('gravidade', [0, 0, 0], COR.azul), nV = p.rotulo('velocidade', [0, 0, 0], COR.turquesa);
  const solta = p.faixa('Solta de', { min: 10, max: 80, passo: 5, valor: 60, unidade: '°', aoMudar: () => p.recomecar() });
  const lt = p.leitura('Tração'), lp = p.leitura('Potência da tração'), lg = p.leitura('Potência da gravidade');
  let x;
  p.inicio(() => { x = [-rad(solta.valor), 0]; arco.pontos(Array.from({ length: 41 }, (_, i) => { const a = rad(solta.valor) * (i / 20 - 1); return [Math.sin(a), 0, -Math.cos(a)]; })); });
  p.fisica(0.002, (h) => { x = rk4(([a, w]) => [w, -(G / HASTE) * Math.sin(a)], x, h * 0.6); });
  p.quadro(() => {
    const [a, w] = x, s = Math.sin(a), c = Math.cos(a), P = [s, 0, -c], S = tracao(a, w), v = 0.15 * w * HASTE;
    bola.position.set(...P); haste.pontos([[0, 0, 0], P]);
    sT.mover([P[0], -0.1, P[2]], [P[0] - K * S * s, -0.1, P[2] + K * S * c]); nT.position.set(P[0] - 0.6 * K * S * s + 0.26 * c, -0.1, P[2] + 0.6 * K * S * c + 0.26 * s);
    sG.mover([P[0], -0.1, P[2]], [P[0], -0.1, P[2] - K * M * G]); const lado = v > 0.03 ? -1 : 1; nG.position.set(P[0] + 0.3 * lado, -0.1, P[2] - 0.75 * K * M * G);
    const anda = Math.abs(v) > 0.03; sV.visible = nV.visible = anda; if (anda) { sV.mover([P[0], -0.1, P[2]], [P[0] + v * c, -0.1, P[2] + v * s]); const f = v + Math.sign(v) * 0.32; nV.position.set(P[0] + f * c, -0.1, P[2] + f * s); }
    lt(`${br(S, 1)} N`); lp('0,0 W'); lg(`${br(-M * G * HASTE * w * s, 1)} W`);
  });
}
