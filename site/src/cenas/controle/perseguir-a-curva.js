import { br } from '../palco.js';
import { ralear, repetir } from './_comum.js';

export const descricao = 'Um robô de duas rodas persegue um ponto à sua frente num caminho em forma de onda. O rastro mostra onde ele corta a curva ou costura.';
export const dica = 'O ponto laranja está a L metros do robô e o arco leva até ele. Com atraso zero, olhar perto é ótimo. Ligue o atraso e tente L = 0,05 m.';
export const opcoes = { camera: [2.3, -4.4, 3.4], alvo: [2.3, -0.15, 0] };

const H = 0.01, V = 0.4, T = 14;
export const caminho = Array.from({ length: 1200 }, (_, i) => [i * 0.005, 0.5 * Math.sin(1.5 * i * 0.005)]);

/** Pure pursuit do capítulo. Cada item: [x, y, rumo, índice do ponto mirado, curvatura, desvio]. */
export function perseguir(L, atraso) {
  let x = 0, y = -0.3, psi = 0, giro = 0, perto = 0;
  const lista = [], dist = ([a, b]) => Math.hypot(a - x, b - y);
  for (let k = 0; k < Math.round(T / H); k++) {
    let melhor = perto;
    for (let i = perto; i < Math.min(perto + 200, caminho.length); i++) if (dist(caminho[i]) < dist(caminho[melhor])) melhor = i;
    perto = melhor;
    let frente = perto;
    while (frente < caminho.length && dist(caminho[frente]) < L) frente++;
    if (frente === caminho.length) frente = perto;
    const dx = caminho[frente][0] - x, dy = caminho[frente][1] - y, yL = -Math.sin(psi) * dx + Math.cos(psi) * dy;
    const curvatura = (2 * yL) / (dx * dx + dy * dy), pedido = V * curvatura;
    lista.push([x, y, psi, frente, curvatura, dist(caminho[perto])]);
    giro = atraso ? giro + (H * (pedido - giro)) / atraso : pedido;
    psi += H * giro; x += H * V * Math.cos(psi); y += H * V * Math.sin(psi);
  }
  return lista;
}

export default function (p) {
  const { COR, THREE } = p;
  p.piso(12, 24).position.x = 2.3;
  p.linha(ralear(caminho, 10).map(([x, y]) => [x, y, 0.005]), COR.claro, 2);
  p.rotulo('caminho', [5.1, 0.95, 0]);
  const robo = p.adicionar(new THREE.Group()), corpo = p.malha(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 40), COR.turquesa);
  corpo.rotation.x = Math.PI / 2; corpo.position.z = 0.09;
  const nariz = p.bola(0.03, COR.claro); nariz.position.set(0.1, 0, 0.12);
  const rodas = [0.13, -0.13].map((y) => { const r = p.roda(0.05, 0.03, COR.claro); r.position.set(0, y, 0.05); return r; });
  robo.add(corpo, nariz, ...rodas);
  const mira = p.bola(0.05, COR.laranja), arco = p.linha([], COR.laranja, 2.5), rastro = p.linha([], COR.turquesa, 3.5);

  const refazer = { aoMudar: () => p.recomecar() };
  const L = p.faixa('Olhar à frente L', { min: 0.05, max: 1, passo: 0.05, valor: 0.8, unidade: 'm', ...refazer });
  const atraso = p.faixa('Atraso no giro', { min: 0, max: 0.4, passo: 0.05, valor: 0, unidade: 's', ...refazer });
  const agora = p.leitura('Desvio agora'), medio = p.leitura('Desvio médio, após 4 s'), pior = p.leitura('Pior desvio, após 4 s');
  let dados;
  p.inicio(() => {
    dados = perseguir(L.valor, atraso.valor);
    const desvios = dados.slice(400).map((d) => d[5] * 1000);
    medio(`${br(desvios.reduce((a, b) => a + b) / desvios.length, 1)} mm`); pior(`${br(Math.max(...desvios), 1)} mm`);
  });
  repetir(p, T - H, (t) => {
    const i = Math.round(t / H), [x, y, psi, frente, k, desvio] = dados[i], [mx, my] = caminho[frente];
    robo.position.set(x, y, 0); robo.rotation.z = psi;
    mira.position.set(mx, my, 0.05);
    // Comprimento do arco que liga o robô ao ponto: corda = 2/k · sen(k·s/2).
    const corda = Math.hypot(mx - x, my - y), s = Math.abs(k) < 1e-6 ? corda : (2 / k) * Math.asin(Math.max(-1, Math.min(1, (k * corda) / 2)));
    arco.pontos(Array.from({ length: 17 }, (_, j) => {
      const l = (s * j) / 16, a = psi + (k * l) / 2, c = Math.abs(k) < 1e-6 ? l : (2 / k) * Math.sin((k * l) / 2);
      return [x + c * Math.cos(a), y + c * Math.sin(a), 0.02];
    }));
    rastro.pontos(ralear(dados.slice(0, i + 1), 5).map(([a, b]) => [a, b, 0.012]));
    agora(`${br(desvio * 1000, 1)} mm`);
  }, { ritmo: 1.5 });
}
