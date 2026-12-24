import { br } from '../palco.js';
import { montarDrone, rastro } from '../voo/_comum.js';
import { C, D, G, KF, setaCurva } from './_bancada.js';

export const descricao = 'O quadrotor solto no ar, com uma seta de empuxo em cada motor. Um toque muda os quatro empuxos por um instante, e o drone sobe, inclina para um lado, inclina para a frente ou gira.';
export const dica = 'Aperte um botão por vez e olhe quais motores ele mexe. Depois invente a sua combinação nos controles. A cena roda três vezes mais devagar, e a câmera segue o drone.';
export const opcoes = { camera: [-1.35, -0.75, 1.45], alvo: [0, 0, 0.78], proporcao: 1.35 };

const MASSA = 1.2, I = [0.02, 0.02, 0.04], TOQUE = 0.3, FIM = 1, LENTA = 3, PAIRADO = (MASSA * G) / 4, K = 0.06, Z0 = 0.75;

/** Empuxo e torques a partir dos quatro empuxos: 1 na frente, 2 à esquerda, 3 atrás, 4 à direita. */
export const somar = ([a, b, c, d]) => [a + b + c + d, D * (b - d), D * (c - a), C * (a - b + c - d)];
/** Aceleração do giro nos eixos do corpo, com o termo giroscópico. */
export const euler = ([p, q, r], [tx, ty, tz]) => [(tx - (I[2] - I[1]) * q * r) / I[0], (ty - (I[0] - I[2]) * p * r) / I[1], (tz - (I[1] - I[0]) * p * q) / I[2]];

export default function (p) {
  const { COR, THREE } = p; p.piso(6, 24); const drone = montarDrone(p, D), trilha = rastro(p, COR.risco);
  const setas = [[D, 0], [0, D], [-D, 0], [0, -D]].map(([x, y], i) => { const s = p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.008), n = p.rotulo(`${i + 1}`, [x * 1.25, y * 1.25, 0.02]); drone.grupo.add(s, n); return { s, x, y }; });
  const curva = setaCurva(p, COR.laranja, 0.13, 0.07, drone.grupo);
  const nomes = ['1 (frente)', '2 (esquerda)', '3 (trás)', '4 (direita)'];
  const toques = nomes.map((nome, i) => p.faixa(`Toque no ${nome}`, { min: -1.5, max: 1.5, passo: 0.05, valor: [0, 0.3, 0, -0.3][i], unidade: 'N', aoMudar: () => p.recomecar() }));
  const usar = (v) => () => { toques.forEach((f, i) => f.definir(v[i])); p.recomecar(); };
  p.botao('Subir', usar([0.5, 0.5, 0.5, 0.5])); p.botao('Rolar', usar([0, 0.3, 0, -0.3]), { destaque: true }); p.botao('Arfar', usar([-0.3, 0, 0.3, 0])); p.botao('Girar', usar([1.5, -1.5, 1.5, -1.5]));
  const li = p.leitura('Inclinação'), lr = p.leitura('Rumo'), la = p.leitura('Aceleração de lado; vertical');
  const pos = new THREE.Vector3(), vel = new THREE.Vector3(), q = new THREE.Quaternion(), dq = new THREE.Quaternion(), teto = new THREE.Vector3(), nariz = new THREE.Vector3();
  let giro, t, ac;
  // A câmera anda junto com o drone; o quadriculado do piso mostra o quanto ele andou.
  let sx = 0, sy = 0, sz = Z0;
  const seguir = () => { for (const o of [p.camera.position, p.orbita.target]) { o.x += pos.x - sx; o.y += pos.y - sy; o.z += 0.6 * (pos.z - sz); } sx = pos.x; sy = pos.y; sz = pos.z; };
  const forcas = () => { const s = t < 0 || t >= 2 * TOQUE ? 0 : t < TOQUE ? 1 : -1; return toques.map((f) => PAIRADO + s * f.valor); };
  p.inicio(() => { pos.set(0, 0, Z0); vel.set(0, 0, 0); q.identity(); giro = [0, 0, 0]; ac = [0, 0, 0]; t = -0.12; trilha.limpar(); });
  p.fisica(0.003, (h) => {
    h /= LENTA; t += h; if (t > FIM) { if (t > FIM + 0.4) p.recomecar(); return; }
    const [T, ...tau] = somar(forcas()), a = euler(giro, tau); giro = giro.map((w, i) => w + h * a[i]);
    const n = Math.hypot(...giro); if (n > 1e-9) q.multiply(dq.setFromAxisAngle(teto.set(...giro).divideScalar(n), n * h)).normalize();
    teto.set(0, 0, 1).applyQuaternion(q); ac = [(teto.x * T) / MASSA, (teto.y * T) / MASSA, (teto.z * T) / MASSA - G];
    vel.x += h * ac[0]; vel.y += h * ac[1]; vel.z += h * ac[2]; pos.addScaledVector(vel, h);
    if (pos.z < 0.06) { pos.z = 0.06; vel.set(0, 0, 0); ac = [0, 0, 0]; t = FIM; } // bateu no chão: para ali
  });
  p.quadro((_, dt) => {
    seguir();
    const f = forcas(), [, , , tz] = somar(f); drone.grupo.position.copy(pos); drone.grupo.quaternion.copy(q); drone.girar(dt, f.map((v) => Math.sqrt(v / KF)));
    setas.forEach(({ s, x, y }, i) => s.mover([x, y, 0.045], [x, y, 0.045 + K * f[i]])); curva(tz * 40); if (t > 0) trilha.marcar(pos.toArray());
    teto.set(0, 0, 1).applyQuaternion(q); nariz.set(1, 0, 0).applyQuaternion(q);
    li(`${br((Math.acos(Math.min(1, teto.z)) * 180) / Math.PI, 0)}°`); lr(`${br((Math.atan2(nariz.y, nariz.x) * 180) / Math.PI, 0)}°`); la(`${br(Math.hypot(ac[0], ac[1]), 1)}; ${br(ac[2], 1)} m/s²`);
  });
}
