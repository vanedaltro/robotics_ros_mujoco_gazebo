import { br } from '../palco.js';
import { sorteador, graus } from './_comum.js';

export const descricao = 'Um robô passeia por 18 segundos no plano. O rastro da odometria se afasta do caminho real, e o do filtro EKF fica colado nele, com uma elipse de dúvida que encolhe a cada GPS.';
export const dica = 'Corte o GPS no meio do passeio e olhe a elipse (aumentada 3 vezes): ela estica de lado, porque a dúvida no rumo vira dúvida lateral.';
export const opcoes = { camera: [0.2, -4.6, 7], alvo: [0.2, 1.95, 0] };

const h = 0.05, BITOLA = 0.4, PASSOS = 360;
const mover = ([x, y, psi], v, w) => [x + h * v * Math.cos(psi), y + h * v * Math.sin(psi), psi + h * w];
const mult = (A, B) => A.map((l) => B[0].map((_, j) => l.reduce((s, a, k) => s + a * B[k][j], 0)));
const transp = (A) => A[0].map((_, j) => A.map((l) => l[j]));

/** O filtro do capítulo 6.5, um passo de 50 ms por vez. */
export class Localizacao {
  constructor(semente = 69) {
    this.s = sorteador(semente); this.k = 0;
    this.real = [0, 0, 0]; this.odo = [0, 0, 0]; this.x = [0, 0, 0];
    this.P = [[0.002, 0, 0], [0, 0.002, 0], [0, 0, 0.002]];
    this.somaOdo = this.somaEkf = 0; this.gps = null;
  }
  passo({ periodo = 10, direita = 1.016, temGps = true } = {}) {
    const { s } = this, w = 0.28 + 0.12 * Math.sin(this.k * h);
    this.real = mover(this.real, 0.65, w);
    const md = (0.65 + (w * BITOLA) / 2) * direita + s.normal(0, 0.012), me = (0.65 - (w * BITOLA) / 2) * 0.989 + s.normal(0, 0.012);
    const v = (md + me) / 2, wEnc = (md - me) / BITOLA, wImu = w + 0.006 + s.normal(0, 0.025);
    this.odo = mover(this.odo, v, wEnc);
    const psi = this.x[2], F = [[1, 0, -h * v * Math.sin(psi)], [0, 1, h * v * Math.cos(psi)], [0, 0, 1]];
    this.x = mover(this.x, v, 0.15 * wEnc + 0.85 * wImu);
    this.P = mult(mult(F, this.P), transp(F));
    [3e-6, 3e-6, 2e-5].forEach((q, i) => { this.P[i][i] += q; });
    const z = [this.real[0] + s.normal(0, 0.09), this.real[1] + s.normal(0, 0.09)];
    this.gps = null; this.k++;
    if (temGps && this.k % periodo === 0) { this.corrigir(z); this.gps = z; }
    this.somaOdo += this.erro(this.odo) ** 2; this.somaEkf += this.erro(this.x) ** 2;
  }
  corrigir(z) {
    const { P, x } = this, R = 0.09 ** 2, a = P[0][0] + R, b = P[0][1], c = P[1][1] + R, det = a * c - b * b;
    const inv = [[c / det, -b / det], [-b / det, a / det]], K = mult(P.map((l) => l.slice(0, 2)), inv), n = [z[0] - x[0], z[1] - x[1]];
    this.x = x.map((v, i) => v + K[i][0] * n[0] + K[i][1] * n[1]);
    const D = K.map((l, i) => [+(i === 0) - l[0], +(i === 1) - l[1], +(i === 2)]), KKt = mult(K, transp(K));
    this.P = mult(mult(D, P), transp(D)).map((l, i) => l.map((v, j) => v + R * KKt[i][j])); // forma de Joseph
  }
  erro(pose) { return Math.hypot(pose[0] - this.real[0], pose[1] - this.real[1]); }
}

export default function (p) {
  const { COR, THREE } = p;
  const chao = p.piso(16, 32); chao.position.set(0.2, 2, -0.01);
  const robo = p.adicionar(new THREE.Group());
  const caixa = p.caixote(0.36, 0.3, 0.16, COR.claro); caixa.position.z = 0.16; robo.add(caixa);
  const nariz = p.caixote(0.08, 0.16, 0.1, COR.azul); nariz.position.set(0.2, 0, 0.16); robo.add(nariz);
  for (const y of [-0.2, 0.2]) { const r = p.roda(0.1, 0.05, 0x39464d); r.position.set(0, y, 0.1); robo.add(r); }
  const rastro = { real: p.linha([], COR.claro, 2.5), odo: p.linha([], COR.laranja, 3.5), x: p.linha([], COR.turquesa, 3.5) };
  const elipse = p.linha([], COR.turquesa, 2.5), nomeOdo = p.rotulo('odometria', [0, 0, 0], COR.laranja), nomeEkf = p.rotulo('EKF', [0, 0, 0], COR.turquesa);
  const pontosGps = Array.from({ length: 36 }, () => { const b = p.bola(0.045, COR.amarelo); b.visible = false; return b; });

  const cada = p.faixa('GPS a cada', { min: 0.5, max: 5, passo: 0.5, valor: 0.5, unidade: 's' });
  const roda = p.faixa('Erro da roda direita', { min: 0, max: 5, passo: 0.1, valor: 1.6, unidade: '%' });
  let temGps = true, filtro, historia, vistos;
  const chave = p.botao('Cortar o GPS', () => { temGps = !temGps; chave.textContent = temGps ? 'Cortar o GPS' : 'Religar o GPS'; }, { destaque: true });
  const lo = p.leitura('RMSE da odometria'), le = p.leitura('RMSE do EKF'), lr = p.leitura('Dúvida no rumo');

  p.inicio(() => { filtro = new Localizacao(); historia = { real: [[0, 0, 0.02]], odo: [[0, 0, 0.03]], x: [[0, 0, 0.04]] }; vistos = 0; pontosGps.forEach((b) => { b.visible = false; }); });
  p.fisica(h / 1.5, () => {
    if (filtro.k >= PASSOS) return;
    filtro.passo({ periodo: Math.round(cada.valor / h), direita: 1 + roda.valor / 100, temGps });
    if (filtro.gps) { const b = pontosGps[vistos++ % 36]; b.position.set(...filtro.gps, 0.05); b.visible = true; }
    if (filtro.k % 3 === 0) for (const [n, z] of [['real', 0.02], ['odo', 0.03], ['x', 0.04]]) historia[n].push([filtro[n][0], filtro[n][1], z]);
  });
  p.quadro(() => {
    for (const n of ['real', 'odo', 'x']) rastro[n].pontos(historia[n]);
    robo.position.set(filtro.real[0], filtro.real[1], 0); robo.rotation.z = filtro.real[2];
    const [[a, b], [, c]] = filtro.P, l11 = Math.sqrt(a), l21 = b / l11, l22 = Math.sqrt(Math.max(0, c - l21 * l21)), raio = 3 * Math.sqrt(5.991);
    elipse.pontos(Array.from({ length: 49 }, (_, i) => { const t = (i * Math.PI) / 24, u = raio * Math.cos(t), w = raio * Math.sin(t); return [filtro.x[0] + l11 * u, filtro.x[1] + l21 * u + l22 * w, 0.05]; }));
    nomeOdo.position.set(filtro.odo[0], filtro.odo[1], 0.35); nomeEkf.position.set(filtro.x[0], filtro.x[1], 0.75);
    nomeOdo.visible = nomeEkf.visible = filtro.k > 60;
    const n = Math.max(1, filtro.k);
    lo(`${br(Math.sqrt(filtro.somaOdo / n), 2)} m`); le(`${br(Math.sqrt(filtro.somaEkf / n), 3)} m`); lr(`± ${br(graus(Math.sqrt(filtro.P[2][2])), 1)}°`);
  });
}
