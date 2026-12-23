import { br, limitar } from '../palco.js';
import { GRAU } from './_comum.js';

export const descricao = 'Um perfil de asa visto de lado, com o ar passando em riscos. Setas mostram a sustentação, o arrasto e o peso do avião.';
export const dica = 'Ache o ângulo que segura o peso a 14 m/s e depois a 8 m/s. Passe de 11,3° e a asa desiste. O ar descolado e a queda depois do estol são só ilustração: o modelo do capítulo para ali.';
export const opcoes = { plano: true, altura: 5.6, alvo: [0.2, 0, 0.35] };

const RHO = 1.225, S = 0.55, PESO = 2 * 9.81, CL_MAX = 1.2, ESTOL = (CL_MAX - 0.25) / 4.8;
// Perfil de Joukowski: o círculo de centro C0 vira asa por z = ζ + 1/ζ.
const C0 = [-0.1, 0.044], R = Math.hypot(1 - C0[0], C0[1]), CURVA = Math.asin(C0[1] / R), N = 560;

export function forcas(alfa, V) {
  const cl = alfa <= ESTOL ? 0.25 + 4.8 * alfa : Math.max(0.65, CL_MAX - 5 * (alfa - ESTOL));
  const qS = 0.5 * RHO * V * V * S, cd = 0.035 + 0.055 * cl * cl + (alfa > ESTOL ? 1.6 * (alfa - ESTOL) : 0);
  return { cl, L: qS * cl, D: qS * cd };
}
const mapa = ([a, b]) => { const n = a * a + b * b; return [a + a / n, b - b / n]; };

/** dζ/dt de uma partícula no escoamento ideal, com a circulação que faz o ar sair liso pela borda de trás. */
function velocidade([a, b], alfa) {
  const x = a - C0[0], y = b - C0[1], n = x * x + y * y, circ = 2 * R * Math.sin(alfa + CURVA);
  // W = e^{-iα} − R² e^{iα}/(ζ−c)² + iΓ/(2π(ζ−c))
  const q = [(x * x - y * y) / (n * n), (-2 * x * y) / (n * n)], c = Math.cos(alfa), s = Math.sin(alfa);
  const re = c - R * R * (c * q[0] - s * q[1]) + (circ * y) / n, im = -s - R * R * (s * q[0] + c * q[1]) + (circ * x) / n;
  const m = a * a + b * b, d = [1 - (a * a - b * b) / (m * m), (2 * a * b) / (m * m)], jac = Math.max(d[0] ** 2 + d[1] ** 2, 0.05);
  return { passo: [re / jac, -im / jac], rapidez: Math.hypot(re, im) / Math.sqrt(jac) };
}

export default function (p) {
  const { THREE, COR } = p;
  const asa = new THREE.Shape(Array.from({ length: 120 }, (_, i) => {
    const t = (2 * Math.PI * i) / 120; return new THREE.Vector2(...mapa([C0[0] + R * Math.cos(t), C0[1] + R * Math.sin(t)]));
  }));
  const perfil = p.adicionar(new THREE.Mesh(new THREE.ShapeGeometry(asa), new THREE.MeshBasicMaterial({ color: COR.claro, side: THREE.DoubleSide })));
  perfil.rotation.order = 'YXZ'; perfil.rotation.x = Math.PI / 2;
  const pos = new Float32Array(N * 6), cor = new Float32Array(N * 6), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  const riscos = p.adicionar(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true }))); riscos.frustumCulled = false;
  const lento = new THREE.Color(COR.risco), rapido = new THREE.Color(COR.azul), c = new THREE.Color();
  const setas = [COR.turquesa, COR.laranja, COR.claro].map((k) => p.seta([0, 0, 0], [0, 0, 1], k, 0.035));
  const nomes = [['sustentação', COR.turquesa], ['arrasto', COR.laranja], ['peso: 19,6 N', COR.claro]].map(([n, k]) => p.rotulo(n, [0, 0, 0], k));
  const angulo = p.faixa('Ângulo de ataque', { min: -4, max: 20, passo: 0.5, valor: 4, unidade: '°' });
  const V = p.faixa('Velocidade no ar', { min: 5, max: 20, passo: 0.5, valor: 10, unidade: 'm/s' });
  const coef = p.leitura('C_L'), sust = p.leitura('Sustentação'), arr = p.leitura('Arrasto');
  // Partículas no plano do círculo, nos eixos da asa.
  const nova = (g, espalhar) => { g.z = [espalhar ? Math.random() * 9 - 4.5 : -4.6, Math.random() * 9 - 5.5]; g.solta = 0; };
  const gotas = Array.from({ length: N }, () => { const g = {}; nova(g, true); return g; });

  p.fisica(1 / 60, (h) => {
    const alfa = angulo.valor * GRAU, estolou = alfa > ESTOL, ritmo = (V.valor / 10) * 1.9;
    gotas.forEach((g, i) => {
      const { passo, rapidez } = velocidade(g.z, alfa), antes = mapa(g.z);
      // Ar descolado: em cima, da metade para trás, ele quase para e se embola.
      const descolado = estolou && antes[0] > -0.6 && antes[0] < 4 && antes[1] > 0 && antes[1] < 0.35 + 0.3 * (antes[0] + 0.6);
      const k = h * ritmo * (descolado ? 0.25 : 1), limite = Math.min(1, 0.08 / (k * Math.hypot(...passo) + 1e-9));
      g.z = [g.z[0] + k * limite * passo[0], g.z[1] + k * limite * passo[1]];
      if (descolado) { g.z[0] += (Math.random() - 0.5) * 0.09; g.z[1] += (Math.random() - 0.5) * 0.09; }
      const dentro = Math.hypot(g.z[0] - C0[0], g.z[1] - C0[1]) < R * 1.005;
      if (g.z[0] > 5 || Math.abs(g.z[1]) > 7 || dentro) { nova(g); }
      const agora = mapa(g.z), d = [agora[0] - antes[0], agora[1] - antes[1]], salto = Math.hypot(...d) > 0.4;
      const [ca, sa] = [Math.cos(alfa), Math.sin(alfa)], mundo = ([x, y]) => [x * ca + y * sa, -x * sa + y * ca];
      const A = mundo(agora), B = mundo(salto ? agora : [agora[0] - 4 * d[0], agora[1] - 4 * d[1]]);
      pos.set([B[0], 0, B[1], A[0], 0, A[1]], i * 6);
      c.lerpColors(lento, rapido, descolado ? 0 : limitar((rapidez - 0.6) / 1.0, 0, 1));
      cor.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
    });
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  });
  p.quadro(() => {
    const alfa = angulo.valor * GRAU, { cl, L, D } = forcas(alfa, V.valor), e = 1.35 / PESO;
    perfil.rotation.y = alfa;
    const o = [-0.9 * Math.cos(alfa), -2, 0.9 * Math.sin(alfa) + 0.05], topo = limitar(L * e, -1.4, 2.6);
    setas[0].mover(o, [o[0], -2, o[2] + topo]); setas[1].mover(o, [o[0] + 3 * D * e, -2, o[2]]); setas[2].mover(o, [o[0], -2, o[2] - 1.35]);
    nomes[0].position.set(o[0] - 0.62, -2, o[2] + topo * 0.9); nomes[1].position.set(o[0] + 3 * D * e + 0.42, -2, o[2] + 0.02); nomes[2].position.set(o[0] - 0.55, -2, o[2] - 1.2);
    coef(br(cl, 2) + (alfa > ESTOL ? ' (estol)' : '')); sust(`${br(L, 1)} N`); arr(`${br(D, 2)} N`);
  });
}
