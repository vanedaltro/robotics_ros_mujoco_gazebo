import { br } from '../palco.js';
import { CX, CY, F, LARGURA, ALTURA } from './_comum.js';

export const descricao = 'A foto de um xadrez de calibração. Os cantos turquesa são os vistos pela câmera; as argolas laranja são o melhor encaixe possível com um foco errado. De frente, o foco errado encaixa perfeitamente.';
export const dica = 'Com 0° de inclinação, chute qualquer foco: o encaixe fica perfeito, só a distância muda. Agora incline o xadrez. O foco errado não tem mais onde se esconder.';
export const opcoes = { plano: true, altura: 2.9, alvo: [0, 0, 0] };
export const estatica = true;

const PASSO = 0.025, Z = 0.45, xadrez = [];
for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) xadrez.push([PASSO * (i - 4), PASSO * (j - 2.5)]);
/** Cantos do xadrez inclinado em torno do eixo horizontal. pose = [inclinação, distância, altura]. */
export const verXadrez = ([a, z, y], f) => xadrez.map(([X, Y]) => { const prof = z + Y * Math.sin(a); return [CX + (f * X) / prof, CY + (f * (y + Y * Math.cos(a))) / prof]; });

/** Melhor pose para explicar os cantos com o foco dado (Gauss–Newton com um pouco de freio). */
export function encaixar(vistos, f, inicio) {
  const residuo = (q) => verXadrez(q, f).flatMap(([u, v], i) => [u - vistos[i][0], v - vistos[i][1]]), custo = (r) => r.reduce((t, e) => t + e * e, 0);
  let q = inicio, r = residuo(q), freio = 1e-3;
  for (let volta = 0; volta < 60; volta++) {
    const J = q.map((_, k) => { const m = [...q]; m[k] += 1e-5; return residuo(m).map((e, i) => (e - r[i]) / 1e-5); });
    const A = J.map((a) => J.map((b) => a.reduce((t, e, i) => t + e * b[i], 0))), g = J.map((a) => a.reduce((t, e, i) => t + e * r[i], 0));
    A.forEach((linha, k) => { linha[k] *= 1 + freio; });
    const d = resolver(A, g), novo = q.map((e, k) => e - d[k]), rn = residuo(novo);
    if (custo(rn) < custo(r)) { q = novo; r = rn; freio /= 5; } else freio *= 5;
  }
  return { pose: q, rms: Math.sqrt(custo(r) / vistos.length) };
}
/** Sistema 3×3 pela regra de Cramer. */
function resolver(A, b) {
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A); return [0, 1, 2].map((k) => det(A.map((l, i) => l.map((e, j) => (j === k ? b[i] : e)))) / D);
}

export default function (p) {
  const { COR, THREE } = p, cena = ([u, v], y = 0) => [(u - CX) / 200, y, (CY - v) / 200];
  p.linha([[0, 0], [LARGURA, 0], [LARGURA, ALTURA], [0, ALTURA], [0, 0]].map((q) => cena(q)), COR.apagado, 2);
  const M = new THREE.Matrix4(), grupo = (geometria, cor) => { const m = p.adicionar(new THREE.InstancedMesh(geometria, new THREE.MeshBasicMaterial({ color: cor }), 54)); m.frustumCulled = false; return m; };
  const pontos = grupo(new THREE.SphereGeometry(0.024, 12, 8), COR.turquesa), argolas = grupo(new THREE.TorusGeometry(0.046, 0.009, 8, 24).rotateX(Math.PI / 2), COR.laranja);
  const por = (m, lista, y) => { lista.forEach((q, i) => m.setMatrixAt(i, M.makeTranslation(...cena(q, y)))); m.instanceMatrix.needsUpdate = true; };

  const inclina = p.faixa('Inclinação do xadrez', { min: 0, max: 50, passo: 1, valor: 0, unidade: '°', aoMudar: atualizar });
  const chute = p.faixa('Foco chutado', { min: 400, max: 900, passo: 10, valor: 800, unidade: 'px', aoMudar: atualizar });
  const le = p.leitura('Erro do encaixe'), lz = p.leitura('Distância que ele acha'); p.leitura('Verdade')('600 px, 45 cm');

  function atualizar() {
    const a = (inclina.valor * Math.PI) / 180, vistos = verXadrez([a, Z, 0], F), { pose, rms } = encaixar(vistos, chute.valor, [a, (Z * chute.valor) / F, 0]);
    por(pontos, vistos, -0.1); por(argolas, verXadrez(pose, chute.valor), 0);
    le(`${br(rms, 2)} px`); lz(`${br(100 * pose[1], 1)} cm`); p.desenhar();
  }
  atualizar();
}
