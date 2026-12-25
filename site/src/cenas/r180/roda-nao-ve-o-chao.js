import { br } from '../palco.js';
import { VOLTAS } from './_base-mujoco.js';

export const descricao = 'Uma base de duas rodas gravada no MuJoCo anda em círculo. O robô colorido é onde ela está; o transparente é onde as rodas dizem que ela está. O leitor troca o piso.';
export const dica = 'O laranja quase não muda de um piso para outro: a roda conta o próprio giro e não vê o chão. Troque o atrito e veja o robô de verdade largar a história no meio.';
export const opcoes = { camera: [0.2, -1.3, 1.75], alvo: [0.2, 0.4, 0] };

const FIM = 6.2, QUARTO = Math.PI / 2;
/** Pose interpolada no instante t. `de` é 0 para o simulador e 3 para a conta das rodas. */
export function pose(atrito, t, de) {
  const v = VOLTAS[atrito], k = Math.min(v.length - 2, Math.floor(t * 10)), f = Math.min(1, t * 10 - k);
  return [0, 1, 2].map((i) => (v[k][de + i] * (1 - f) + v[k + 1][de + i] * f) / 1000);
}
export const distancia = (atrito, t) => { const a = pose(atrito, t, 0), b = pose(atrito, t, 3); return Math.hypot(a[0] - b[0], a[1] - b[1]); };

export default function (p) {
  const { COR, THREE } = p;
  p.piso(5, 25).position.z = -0.002;
  const base = (cor, fantasma) => {
    const g = p.adicionar(new THREE.Group()), chassi = p.caixote(0.34, 0.3, 0.07, cor), nariz = p.caixote(0.05, 0.12, 0.03, COR.claro), rodas = [-0.2, 0.2].map((y) => { const r = p.roda(0.1, 0.04, COR.risco); r.position.set(0, y, 0.1); return r; });
    chassi.position.z = 0.1; nariz.position.set(0.17, 0, 0.13); g.add(chassi, nariz, ...rodas);
    if (fantasma) g.traverse((o) => { if (o.isMesh) Object.assign(o.material, { transparent: true, opacity: 0.35, depthWrite: false }); });
    return g;
  };
  const pecas = [{ de: 0, robo: base(COR.turquesa), rastro: p.linha([], COR.turquesa, 5) }, { de: 3, robo: base(COR.laranja, true), rastro: p.linha([], COR.laranja, 4) }];
  const folga = p.linha([], COR.vermelho, 3);
  p.rotulo('largada', [-0.12, -0.16, 0]);

  let t = 0;
  const atrito = p.escolha('Atrito do piso', [['1', '1 · borracha no cimento'], ['0.3', '0,3 · piso encerado'], ['0.1', '0,1 · piso molhado'], ['0.03', '0,03 · gelo']], { aoMudar: () => p.recomecar() });
  const quanto = p.escolha('Percurso', [['quarto', 'Um quarto de volta'], ['volta', 'Quase uma volta']], { aoMudar: () => p.recomecar() });
  const lr = p.leitura('O robô está em'), lo = p.leitura('As rodas dizem'), ld = p.leitura('Diferença');
  p.inicio(() => { t = 0; });
  p.quadro((_, dt) => {
    const fim = quanto.valor === 'quarto' ? QUARTO : FIM;
    t += Math.max(0, dt) * (quanto.valor === 'quarto' ? 0.6 : 1.2);
    if (t > fim + 2) t = 0;
    const agora = Math.min(t, fim), textos = pecas.map(({ de, robo, rastro }) => {
      const [x, y, rumo] = pose(atrito.valor, agora, de), n = Math.max(1, Math.ceil(agora * 20));
      robo.position.set(x, y, 0); robo.rotation.z = rumo;
      rastro.pontos(Array.from({ length: n + 1 }, (_v, i) => { const q = pose(atrito.valor, (agora * i) / n, de); return [q[0], q[1], 0.003 + de / 1000]; }));
      return `${br(x, 2)}; ${br(y, 2)} m`;
    });
    folga.pontos(pecas.map(({ robo }) => [robo.position.x, robo.position.y, 0.2]));
    lr(textos[0]); lo(textos[1]); ld(`${br(1000 * distancia(atrito.valor, agora), 0)} mm`);
  });
}
