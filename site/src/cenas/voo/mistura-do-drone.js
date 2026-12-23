import { br, limitar } from '../palco.js';
import { montarDrone, pintar } from './_comum.js';

export const descricao = 'Um drone visto em 3D com uma seta de empuxo em cada rotor. Você pede rolagem, arfagem e guinada, e as quatro forças se repartem.';
export const dica = 'O drone é solto por 0,2 s, em câmera dez vezes mais lenta. Peça 1,4 N·m de rolagem: rotor em vermelho bateu no limite de 0 ou 6 N.';
export const opcoes = { camera: [-0.62, -0.72, 0.62], alvo: [0, 0, 0.07] };

const PESO = 1.2 * 9.81, D = 0.2, C = 0.015, TETO = 6, KF = 1e-5, INERCIA = [0.02, 0.02, 0.04], ESCALA = 0.05;

/** Inversa da matriz de mistura do capítulo, resolvida à mão. */
export const repartir = (T, tx, ty, tz) => [T / 4 - ty / (2 * D) + tz / (4 * C), T / 4 + tx / (2 * D) - tz / (4 * C), T / 4 + ty / (2 * D) + tz / (4 * C), T / 4 - tx / (2 * D) - tz / (4 * C)];
export const misturar = ([a, b, c, d]) => [a + b + c + d, D * (b - d), D * (c - a), C * (a - b + c - d)];

export default function (p) {
  const { COR, THREE } = p;
  const drone = montarDrone(p, D);
  const setas = [[D, 0], [0, D], [-D, 0], [0, -D]].map(([x, y], i) => {
    const seta = p.seta([x, y, 0.04], [x, y, 0.2], COR.turquesa, 0.007), nome = p.rotulo('', [x, y, 0.2]);
    drone.grupo.add(seta, nome);
    return { x, y, seta, nome, i };
  });
  const rolagem = p.faixa('Rolagem', { min: -1.5, max: 1.5, passo: 0.1, valor: 0.1, casas: 1, unidade: 'N·m', aoMudar: () => p.recomecar() });
  const arfagem = p.faixa('Arfagem', { min: -1.5, max: 1.5, passo: 0.1, valor: 0, casas: 1, unidade: 'N·m', aoMudar: () => p.recomecar() });
  const guinada = p.faixa('Guinada', { min: -0.18, max: 0.18, passo: 0.01, valor: 0, unidade: 'N·m', aoMudar: () => p.recomecar() });
  const total = p.leitura('Empuxo total'), recebido = p.leitura('Torques recebidos (x; y; z)');
  const omega = new THREE.Vector3(), giro = new THREE.Quaternion();
  let forcas, torque, t;

  p.inicio(() => {
    forcas = repartir(PESO, rolagem.valor, arfagem.valor, guinada.valor).map((f) => limitar(f, 0, TETO));
    const pedidas = repartir(PESO, rolagem.valor, arfagem.valor, guinada.valor);
    let T; [T, ...torque] = misturar(forcas);
    for (const { x, y, seta, nome, i } of setas) {
      const topo = 0.045 + ESCALA * forcas[i], cortou = Math.abs(forcas[i] - pedidas[i]) > 1e-6;
      seta.mover([x, y, 0.045], [x, y, topo]); pintar(seta, cortou ? COR.vermelho : COR.turquesa);
      nome.texto(`${i + 1}: ${br(forcas[i], 2)} N${cortou ? ' (limite)' : ''}`); nome.position.set(x, y, topo + 0.03);
    }
    total(`${br(T, 2)} N`); recebido(`${torque.map((v) => br(v, 2)).join('; ')} N·m`);
    omega.set(0, 0, 0); drone.grupo.quaternion.identity(); t = 0;
  });
  p.fisica(0.01, (h) => {
    t += h;
    if (t > 3.2) { t = 0; omega.set(0, 0, 0); drone.grupo.quaternion.identity(); }
    if (t < 0.6 || t > 2.6) return; // pausa nivelado, solta por 0,2 s reais e segura a pose
    const real = h / 10;
    ['x', 'y', 'z'].forEach((eixo, i) => { omega[eixo] += (real * torque[i]) / INERCIA[i]; });
    const angulo = omega.length() * real;
    if (angulo > 0) drone.grupo.quaternion.multiply(giro.setFromAxisAngle(omega.clone().normalize(), angulo)).normalize();
  });
  p.quadro((_, dt) => drone.girar(dt, forcas.map((f) => Math.sqrt(f / KF))));
}
