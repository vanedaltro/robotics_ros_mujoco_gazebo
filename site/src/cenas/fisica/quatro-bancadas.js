import { montarDrone } from '../voo/_comum.js';
import { G, montarBarra, montarHaste, montarHelice } from './_bancada.js';

export const descricao = 'Quatro bancadas lado a lado. Uma hélice que só sobe e desce em uma haste; uma barra com dois motores que também gira em torno da haste; a mesma barra com um pino que a deixa inclinar; e o quadrotor solto.';
export const dica = 'Cada bancada libera um movimento a mais que a anterior. Arraste para ver de cima.';
export const opcoes = { camera: [-0.25, -2.75, 1.35], alvo: [0, 0, 0.5], proporcao: 1.75 };

const X = [-0.98, -0.4, 0.27, 0.95], H = 0.95;

export default function (p) {
  const { COR, THREE } = p; p.piso(6, 24);
  X.slice(0, 3).forEach((x) => { montarHaste(p, H).position.x = x; });
  const uma = montarHelice(p, 0.36), carro = p.caixote(0.07, 0.07, 0.05, COR.turquesa); uma.grupo.add(carro); carro.position.z = -0.02;
  const gira = montarBarra(p), inclina = montarBarra(p), pai = p.adicionar(new THREE.Group()), drone = montarDrone(p, 0.2); pai.add(inclina.grupo);
  pai.position.x = X[2]; pai.rotation.z = Math.PI / 2; // a barra inclina de frente para a câmera
  ['1: sobe', '2: + gira', '3: + inclina', '4: voa'].forEach((nome, i) => p.rotulo(nome, [X[i], 0, 1.12], i === 3 ? COR.turquesa : COR.claro));
  p.quadro((t, dt) => {
    const onda = (w, fase = 0) => Math.sin(w * t + fase);
    uma.grupo.position.set(X[0], 0, 0.45 + 0.25 * onda(1.3)); uma.girar(dt, 540);
    gira.grupo.position.set(X[1], 0, 0.45 + 0.18 * onda(1.1, 1)); gira.grupo.rotation.z = 1.4 * onda(0.8);
    inclina.grupo.position.z = 0.45 + 0.12 * onda(1.2, 2); inclina.grupo.rotation.x = 0.5 * onda(1.6);
    for (const b of [gira, inclina]) b.helices.forEach((h, i) => h.girar(dt, 540, i ? 1 : -1));
    // Solto, só acelera de lado quem inclina: x'' = g tan(arfagem), com a altura mantida.
    const w = 1.9, a = 0.12, arfagem = Math.atan((-a * w * w * onda(w)) / G), rolagem = -Math.atan((-a * w * w * onda(w, Math.PI / 2)) / G);
    drone.grupo.position.set(X[3] + a * onda(w), a * onda(w, Math.PI / 2), 0.5); drone.grupo.rotation.set(rolagem, arfagem, 0, 'ZYX'); drone.girar(dt);
  });
}
