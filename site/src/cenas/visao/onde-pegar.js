import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';

export const descricao = 'Uma peça em L vista de cima e uma garra de dois dedos. Em cada contato aparece o cone de atrito. Linhas finas mostram 60 tentativas com o erro da visão: turquesa quando seguram, vermelhas quando falham.';
export const dica = 'A pega inicial passa pelo centro de massa e funciona no papel. Com o erro da visão, uma em cada dez falha: o canto está perto demais. Aperte o botão e compare.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0.15, 0, 0.12] };
export const estatica = true;

const PECA = [[0, 0], [80, 0], [80, 25], [25, 25], [25, 70], [0, 70]], CENTRO = [30.1, 25.1], ABERTURA = 60, LIMITE_GIRO = (mu) => (2 * (2 / 3) * mu * 10 * 8) / (0.3 * 9.81);
export function contatos(angulo, desvio) {
  const d = [Math.cos(angulo), Math.sin(angulo)], lado = [-d[1], d[0]], fora = [];
  PECA.forEach((a, i) => {
    const b = PECA[(i + 1) % 6], f = (q) => (q[0] - CENTRO[0]) * lado[0] + (q[1] - CENTRO[1]) * lado[1] - desvio, fa = f(a), fb = f(b);
    if (fa * fb >= 0) return;
    const k = fa / (fa - fb), q = [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])], c = Math.hypot(b[0] - a[0], b[1] - a[1]);
    fora.push({ q, t: (q[0] - CENTRO[0]) * d[0] + (q[1] - CENTRO[1]) * d[1], n: [-(b[1] - a[1]) / c, (b[0] - a[0]) / c] });
  });
  return { d, lado, fora: fora.sort((a, b) => a.t - b.t) };
}
/** '' quando segura; senão, o motivo. */
export function motivo(angulo, desvio, mu) {
  const { d, fora } = contatos(angulo, desvio); if (fora.length < 2) return 'fecha no ar';
  const [a, b] = [fora[0], fora.at(-1)], cone = Math.cos(Math.atan(mu));
  if (b.t - a.t >= ABERTURA) return 'larga demais';
  if (d[0] * a.n[0] + d[1] * a.n[1] <= cone || -d[0] * b.n[0] - d[1] * b.n[1] <= cone) return 'dedo escorrega';
  return Math.abs(desvio) > LIMITE_GIRO(mu) ? 'a peça gira' : '';
}
export const RUIDO = (() => { const s = sorteador(4); return Array.from({ length: 1000 }, () => [s.normal(0, (3 * Math.PI) / 180), s.normal(0, 3)]); })();
export const chance = (angulo, desvio, mu) => RUIDO.filter(([e, s]) => !motivo(angulo + e, desvio + s, mu)).length / RUIDO.length;

export default function (p) {
  const { COR, THREE } = p, P = ([x, y], frente = 0) => [(x - 38) / 34, frente, (y - 32) / 34];
  const forma = new THREE.Shape(PECA.map((q) => new THREE.Vector2((q[0] - 38) / 34, (q[1] - 32) / 34))), chapa = p.adicionar(new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.MeshBasicMaterial({ color: 0x35505a, side: 2 }))); chapa.rotation.x = Math.PI / 2; chapa.position.y = 0.3;
  p.linha([...PECA, PECA[0]].map((q) => P(q, 0.2)), COR.claro, 2.5);
  const tentativas = RUIDO.slice(0, 60).map(() => p.linha([], COR.turquesa, 1)), eixo = p.linha([], COR.amarelo, 3), dedos = [0, 1].map(() => p.linha([], COR.amarelo, 9)), cones = [0, 1].map(() => p.linha([], COR.laranja, 2.5));
  const centro = p.adicionar(new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), new THREE.MeshBasicMaterial({ color: COR.claro }))); centro.position.set(...P(CENTRO, -0.3)); p.rotulo('centro de massa', [P(CENTRO)[0] + 0.62, -0.3, P(CENTRO)[2] + 0.17]);

  const ang = p.faixa('Direção da garra', { min: 0, max: 175, passo: 5, valor: 90, unidade: '°', aoMudar: atualizar }), des = p.faixa('Distância do centro', { min: -40, max: 40, passo: 2, valor: 0, unidade: 'mm', aoMudar: atualizar }), mu = p.faixa('Atrito μ', { min: 0.1, max: 0.8, passo: 0.05, valor: 0.5, aoMudar: atualizar });
  p.botao('Ir para a mais robusta', () => { ang.definir(5); des.definir(10); mu.definir(0.5); atualizar(); }, { destaque: true });
  const lp = p.leitura('No papel'), lc = p.leitura('Com o erro da visão');

  function atualizar() {
    const a = (ang.valor * Math.PI) / 180, { d, lado, fora } = contatos(a, des.valor), em = (dir, l, s, t) => [CENTRO[0] + s * l[0] + t * dir[0], CENTRO[1] + s * l[1] + t * dir[1]], falha = motivo(a, des.valor, mu.valor);
    tentativas.forEach((l, i) => { const [e, s] = RUIDO[i], c = contatos(a + e, des.valor + s), ruim = motivo(a + e, des.valor + s, mu.valor); l.material.color.setHex(ruim ? COR.vermelho : COR.turquesa); const t = c.fora.length > 1 ? [c.fora[0].t - 6, c.fora.at(-1).t + 6] : [-30, 30]; l.pontos(t.map((q) => P(em(c.d, c.lado, des.valor + s, q), 0.05))); });
    const pontas = fora.length > 1 ? [fora[0], fora.at(-1)] : []; eixo.pontos(pontas.length ? pontas.map((c) => P(c.q, -0.1)) : [-45, 45].map((t) => P(em(d, lado, des.valor, t), -0.1)));
    [0, 1].forEach((i) => {
      const c = pontas[i]; if (!c) { dedos[i].pontos([]); cones[i].pontos([]); return; }
      const s = i ? 1 : -1, q = [c.q[0] + s * 2 * d[0], c.q[1] + s * 2 * d[1]]; dedos[i].material.color.setHex(falha ? COR.vermelho : COR.amarelo); dedos[i].pontos([-6, 6].map((l) => P([q[0] + l * lado[0], q[1] + l * lado[1]], -0.2)));
      const g = Math.atan(mu.valor), raio = (w) => P([c.q[0] + 14 * (c.n[0] * Math.cos(w) - c.n[1] * Math.sin(w)), c.q[1] + 14 * (c.n[0] * Math.sin(w) + c.n[1] * Math.cos(w))], -0.15); cones[i].pontos([raio(-g), P(c.q, -0.15), raio(g)]);
    });
    lp(falha || 'segura'); lc(`${br(100 * chance(a, des.valor, mu.valor), 0)}% de sucesso`); p.desenhar();
  }
  atualizar();
}
