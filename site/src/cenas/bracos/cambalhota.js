import { br, rk4 } from '../palco.js';

export const descricao = 'Um bloco gira sem torque nenhum. Em torno do eixo de inércia do meio, ele vira de cabeça para baixo sozinho, e a seta do momento angular não se mexe.';
export const dica = 'A seta amarela é o momento angular, parado no espaço. Diminua o empurrão: a cambalhota atrasa, mas vem.';
export const opcoes = { proporcao: 1.2, camera: [2.6, -4.2, 1.6], alvo: [0, 0, 0.15] };

/** Momentos do capítulo, em kg·m². O bloco desenhado tem exatamente esta proporção: x² : y² : z² = 5 : 3 : 1. */
export const I = [0.02, 0.03, 0.04];
const LADOS = [Math.sqrt(5), Math.sqrt(3), 1].map((v) => v * 0.62);

/** Equação de Euler sem torque, junto com o quatérnio (x, y, z, w) da atitude. */
export function giroLivre([w1, w2, w3, x, y, z, w]) {
  return [
    ((I[1] - I[2]) / I[0]) * w2 * w3, ((I[2] - I[0]) / I[1]) * w3 * w1, ((I[0] - I[1]) / I[2]) * w1 * w2,
    (w * w1 + y * w3 - z * w2) / 2, (w * w2 + z * w1 - x * w3) / 2, (w * w3 + x * w2 - y * w1) / 2, (-x * w1 - y * w2 - z * w3) / 2,
  ];
}
export const energia = (w) => (I[0] * w[0] ** 2 + I[1] * w[1] ** 2 + I[2] * w[2] ** 2) / 2;

export default function (p) {
  const { COR, THREE } = p;
  const cores = [COR.claro, COR.apagado, COR.azul, COR.amarelo, COR.turquesa, COR.laranja];
  const bloco = p.adicionar(new THREE.Mesh(new THREE.BoxGeometry(...LADOS), cores.map((cor) => p.material(cor))));
  const seta = p.seta([0, 0, 0], [0, 0, 1], COR.amarelo, 0.025), nome = p.rotulo('momento angular', [0, 0, 1.65], COR.amarelo);
  let eixo = 1, x, virada, relogio;
  const empurrao = p.faixa('Empurrão nos outros eixos', { min: 0.0001, max: 0.05, passo: 0.0001, valor: 0.01, unidade: 'rad/s', aoMudar: () => p.recomecar() });
  const botoes = ['Menor inércia', 'A do meio', 'Maior inércia'].map((texto, i) => p.botao(texto, () => { eixo = i; p.recomecar(); }));
  const giro = p.leitura('Giro em torno do eixo'), quando = p.leitura('Primeira virada'), conta = p.leitura('Energia');

  p.inicio(() => {
    botoes.forEach((b, i) => { b.classList.toggle('destaque', i === eixo); b.setAttribute('aria-pressed', i === eixo); });
    const w = [0, 1, 2].map((i) => (i === eixo ? 3 : empurrao.valor));
    // Atitude inicial que põe o momento angular de pé: ele fica ali para sempre.
    const H = new THREE.Vector3(...w.map((v, i) => v * I[i])).normalize();
    x = [...w, ...new THREE.Quaternion().setFromUnitVectors(H, new THREE.Vector3(0, 0, 1)).toArray()];
    virada = null; relogio = 0;
    seta.mover([0, 0, 0], [0, 0, 1.5]);
  });
  p.fisica(0.002, (h) => {
    x = rk4(giroLivre, x, h); relogio += h;
    if (virada === null && x[eixo] < 0) virada = relogio;
  });
  p.quadro(() => {
    bloco.quaternion.set(...x.slice(3)).normalize();
    const H = new THREE.Vector3(...I.map((m, i) => m * x[i])).applyQuaternion(bloco.quaternion).normalize().multiplyScalar(1.5);
    seta.mover([0, 0, 0], H.toArray()); nome.position.copy(H).multiplyScalar(1.1);
    giro(`${br(x[eixo], 2)} rad/s`);
    quando(virada === null ? `ainda não (${br(relogio, 0)} s)` : `${br(virada, 1)} s`);
    conta(`${br(energia(x) * 1000, 2)} mJ`);
  });
}
