import { br } from '../palco.js';
import { repetir } from '../controle/_comum.js';
import { sorteador } from '../estimacao/_comum.js';

export const descricao = 'Dois blocos com uma ponta vão da mesma pose inicial à mesma pose final. O turquesa, com slerp, faz um arco limpo. O laranja mistura os três ângulos e dá voltas à toa. O rastro fica desenhado em uma esfera.';
export const dica = 'Turquesa: slerp. Laranja: média de rolagem, arfagem e guinada. Os dois saem e chegam juntos. Aperte "Sem trocar o sinal" para ver o slerp ir pelo lado longo.';
export const opcoes = { camera: [2.6, -3.6, 2.2], alvo: [0, 0, 0] };

const DURACAO = 4, PONTOS = 121, GRAU = Math.PI / 180;

/** Slerp de [x, y, z, w]. Com `curto`, troca o sinal de b se preciso. */
export function slerp(a, b, t, curto = true) {
  let c = a.reduce((s, v, i) => s + v * b[i], 0);
  if (curto && c < 0) { b = b.map((v) => -v); c = -c; }
  const ang = Math.acos(Math.min(1, Math.max(-1, c)));
  if (Math.sin(ang) < 1e-6) return a.map((v, i) => v + t * (b[i] - v));
  return a.map((v, i) => (Math.sin((1 - t) * ang) * v + Math.sin(t * ang) * b[i]) / Math.sin(ang));
}

export default function (p) {
  const { COR, THREE } = p, esfera = p.adicionar(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: COR.apagado, wireframe: true, transparent: true, opacity: 0.12 })));
  esfera.rotation.x = Math.PI / 2;
  const corpo = (cor, tamanho) => {
    const g = p.adicionar(new THREE.Group()), bloco = p.caixote(0.5 * tamanho, 0.32 * tamanho, 0.16 * tamanho, cor), haste = p.caixote(1, 0.02, 0.02, cor), aba = p.caixote(0.08, 0.05, 0.3, cor), ponta = p.bola(0.05, cor);
    haste.position.x = 0.5; aba.position.set(-0.2, 0, 0.18); ponta.position.x = 1; g.add(bloco, haste, aba, ponta); g.rastro = p.linha([], cor, 4); return g;
  };
  const limpo = corpo(COR.turquesa, 1), torto = corpo(COR.laranja, 0.9);
  const inicio = p.rotulo('saída', [0, 0, 0], COR.claro), fim = p.rotulo('chegada', [0, 0, 0], COR.claro);

  const poses = [[[0, 60, 0], [180, 60, 180]], [[20, 10, -60], [150, -60, 80]], [[-90, 40, 0], [60, 70, 130]]], s = sorteador(4);
  let qual = 0, curto = true;
  p.botao('Outra dupla de poses', () => { if (++qual === poses.length) poses.push([0, 1].map(() => [s.uniforme(-150, 150), s.uniforme(-80, 80), s.uniforme(-150, 150)])); p.recomecar(); }, { destaque: true });
  const sinal = p.botao('Sem trocar o sinal', () => { curto = !curto; sinal.textContent = curto ? 'Sem trocar o sinal' : 'Trocar o sinal quando preciso'; p.recomecar(); });
  const ld = p.leitura('Ângulo entre as poses'), ls = p.leitura('Giro total: slerp'), le = p.leitura('Giro total: três ângulos');

  // Guinada em z, depois arfagem em y, depois rolagem em x.
  const doEuler = ([r, a, g]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r * GRAU, a * GRAU, g * GRAU, 'ZYX'));
  let filmes;
  const total = (qs) => qs.slice(1).reduce((c, q, i) => c + q.angleTo(qs[i]), 0) / GRAU;
  p.inicio(() => {
    const [a, b] = poses[qual], A = doEuler(a); let B = doEuler(b);
    if (!curto && A.dot(B) > 0) B = new THREE.Quaternion(-B.x, -B.y, -B.z, -B.w); // o mesmo giro, escrito com o outro sinal
    const t = Array.from({ length: PONTOS }, (_, i) => i / (PONTOS - 1));
    filmes = [t.map((u) => new THREE.Quaternion(...slerp(A.toArray(), B.toArray(), u, curto))), t.map((u) => doEuler(a.map((v, i) => v + u * (b[i] - v))))];
    const ponta = (q) => new THREE.Vector3(1.12, 0, 0).applyQuaternion(q); inicio.position.copy(ponta(A)); fim.position.copy(ponta(B));
    ld(`${br(A.angleTo(B) / GRAU, 0)}°`); ls(`${br(total(filmes[0]), 0)}°`); le(`${br(total(filmes[1]), 0)}°`);
  });
  repetir(p, DURACAO, (t) => {
    const u = (t / DURACAO) * (PONTOS - 1), i = Math.min(PONTOS - 2, Math.floor(u));
    [limpo, torto].forEach((g, n) => {
      const f = filmes[n]; g.quaternion.slerpQuaternions(f[i], f[i + 1], u - i);
      g.rastro.pontos([...f.slice(0, i + 1), g.quaternion].map((q) => new THREE.Vector3(1, 0, 0).applyQuaternion(q).toArray()));
    });
  });
}
