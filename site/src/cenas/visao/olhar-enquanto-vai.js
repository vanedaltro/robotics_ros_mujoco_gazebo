import { br } from '../palco.js';

export const descricao = 'Uma mesa vista de cima, com um copo e duas garras. A laranja olha uma vez, calcula e vai. A turquesa tira 30 fotos por segundo e corrige o caminho o tempo todo.';
export const dica = 'Empurre o copo no meio do caminho: só a turquesa percebe. Depois entorte a câmera. Até perto de 90° ela ainda chega, em espiral; passando disso, foge do copo.';
export const opcoes = { plano: true, altura: 3.3, alvo: [0, 0, -0.05], proporcao: 1.5 };

export const H = 1 / 30;
const ESCALA = 6, EXAGERO = 0.55 / 0.5; // o programa acha que a mesa está a 55 cm; está a 50 cm
/** O que o programa pensa que falta andar, com a câmera torta de `a` radianos. */
export const medir = ([x, y], [mx, my], a) => { const dx = x - mx, dy = y - my, c = Math.cos(a), s = Math.sin(a); return [EXAGERO * (c * dx + s * dy), EXAGERO * (c * dy - s * dx)]; };

export default function (p) {
  const { COR, THREE } = p, P = ([x, y], frente = 0) => [(x - 0.2) * ESCALA, frente, (y - 0.02) * ESCALA];
  for (let x = -0.1; x < 0.52; x += 0.1) p.linha([P([x, -0.22], 0.2), P([x, 0.26], 0.2)], 0x24353d, 1);
  for (let y = -0.2; y < 0.27; y += 0.1) p.linha([P([-0.12, y], 0.2), P([0.52, y], 0.2)], 0x24353d, 1);
  const copo = p.linha([], COR.claro, 4), aro = Array.from({ length: 33 }, (_, i) => [0.026 * Math.cos((i * Math.PI) / 16), 0.026 * Math.sin((i * Math.PI) / 16)]), nome = p.rotulo('copo', [0, 0, 0]);
  const garra = (cor, texto, x) => { const m = p.adicionar(new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), new THREE.MeshBasicMaterial({ color: cor }))); p.rotulo(texto, P([x, -0.255]), cor); return { m, rastro: p.linha([], cor, 2.5), pos: [0, 0], pontos: [] }; };
  const cega = garra(COR.laranja, 'olhou uma vez', 0.07), atenta = garra(COR.turquesa, 'olha sempre', 0.33);

  const refazer = { aoMudar: () => p.recomecar() };
  const torta = p.faixa('Câmera torta', { min: 0, max: 100, passo: 1, valor: 5, unidade: '°', ...refazer });
  const ganho = p.faixa('Ganho', { min: 1, max: 15, passo: 0.5, valor: 3, unidade: '1/s', ...refazer });
  const atraso = p.faixa('Atraso da foto', { min: 0, max: 6, passo: 1, valor: 0, unidade: 'fotos', ...refazer });
  p.botao('Empurrar o copo', () => { alvo = [alvo[0], alvo[1] > 0.12 ? 0.02 : alvo[1] + 0.04]; }, { destaque: true });
  const lc = p.leitura('Falta, olhando uma vez'), la = p.leitura('Falta, olhando sempre');
  let alvo, destino, fila;

  function desenharGarra(g) { g.m.position.set(...P(g.pos, -0.2)); g.rastro.pontos(g.pontos.map((q) => P(q, -0.05))); }
  function mostrar() {
    copo.pontos(aro.map(([a, b]) => P([alvo[0] + a, alvo[1] + b]))); nome.position.set(P(alvo)[0], 0, P(alvo)[2] + 0.32);
    desenharGarra(cega); desenharGarra(atenta);
    const falta = (g) => { const d = 1000 * Math.hypot(alvo[0] - g.pos[0], alvo[1] - g.pos[1]); return d > 999 ? 'fugiu' : `${br(d, d < 9.95 ? 1 : 0)} mm`; }; lc(falta(cega)); la(falta(atenta));
  }
  p.inicio(() => {
    alvo = [0.3, 0.1]; for (const g of [cega, atenta]) { g.pos = [0, 0]; g.pontos = [[0, 0]]; }
    const a = (torta.valor * Math.PI) / 180; destino = medir(alvo, [0, 0], a); fila = Array(atraso.valor).fill(destino); mostrar();
  });
  const guardar = (g) => { const u = g.pontos.at(-1); if (Math.hypot(g.pos[0] - u[0], g.pos[1] - u[1]) > 0.002 && g.pontos.length < 900) g.pontos.push([...g.pos]); };
  p.fisica(H, () => {
    fila.push(medir(alvo, atenta.pos, (torta.valor * Math.PI) / 180)); const e = fila.shift();
    if (Math.hypot(...atenta.pos) < 2) atenta.pos = atenta.pos.map((v, i) => v + H * ganho.valor * e[i]);
    cega.pos = cega.pos.map((v, i) => v + H * 3 * (destino[i] - v)); guardar(cega); guardar(atenta);
  });
  p.quadro((_, dt) => { if (dt > 0) mostrar(); });
}
