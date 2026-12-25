import { IDENTIDADE, TIPOS, anda, gira, mover, vezes } from './_cadeia.js';

export const descricao = 'Uma junta de cada vez, em 3D. A parte cinza fica presa e a turquesa se mexe. Uma lista troca o tipo de junta, e há um controle para cada movimento livre.';
export const dica = 'Ela se mexe sozinha até você pegar um controle. Conte os controles: é o número de graus de liberdade. Recomeçar devolve o movimento.';
export const opcoes = { camera: [2.5, -3.5, 1.9], alvo: [0, 0, 0.1], proporcao: 1.35, zoom: true };

const G = Math.PI / 180, VOLTA = 0.35; // m por volta do parafuso desta cena
/** tipo, eixo, curso de cada movimento (graus ou metros) e onde se vê em um robô ou na cozinha. */
const JUNTAS = {
  R: ['z', [180], 'cotovelo, roda, dobradiça'], P: ['x', [0.55], 'gaveta, elevador, eixo de impressora 3D'], H: ['x', [540], 'tampa de pote, fuso de impressora'],
  C: ['x', [180, 0.55], 'trinco de portão, haste na bucha'], U: ['z', [45, 45], 'cardã de caminhão, tornozelo'], E: ['z', [0.6, 0.4, 180], 'copo na mesa, caixa no chão'],
  S: ['z', [180, 35, 35], 'ombro, quadril, retrovisor'], F: ['z', [], 'peça parafusada, sensor no chassi'], L: ['z', [0.5, 0.5, 0.4, 180, 45, 45], 'drone, satélite, robô que pula'],
};
const matriz = (m, q) => (m[0] === 'H' ? vezes(gira(m[1], q), anda(m[1], (VOLTA * q) / (2 * Math.PI))) : mover(m, q));

/** Desenha a junta. fixo fica parado, movel leva a matriz inteira e meio só o primeiro giro (cruzeta). */
function desenhar(p, tipo, { fixo, meio, movel }) {
  const { THREE, COR } = p, cinza = COR.risco, cor = COR.turquesa;
  const por = (g, m, em = [0, 0, 0]) => { m.position.set(...em); g.add(m); return m; };
  const cubo = (g, t, em, c) => por(g, p.caixote(...t, c), em);
  const tubo = (g, raio, comp, eixo, em, c, extra) => { const m = p.malha(new THREE.CylinderGeometry(raio, raio, comp, 48, 1, extra?.aberto ?? false), c, extra?.material); if (eixo === 'x') m.rotation.z = Math.PI / 2; if (eixo === 'z') m.rotation.x = Math.PI / 2; return por(g, m, em); };
  const vidro = { transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide };
  const eixo = (de, ate) => fixo.add(p.linha([de, ate], COR.laranja, 2.5, { tracejada: true }));
  const pe = (z = -0.35) => { cubo(fixo, [0.16, 0.16, 0.75 + z], [0, 0, (z - 0.75) / 2], cinza); cubo(fixo, [0.9, 0.7, 0.08], [0, 0, -0.78], cinza); };
  if (tipo === 'F') { cubo(fixo, [1.3, 0.9, 0.16], [0, 0, -0.08], cinza); cubo(movel, [0.6, 0.45, 0.6], [0, 0, 0.36], cor); cubo(movel, [1, 0.6, 0.08], [0, 0, 0.04], cor); for (const x of [-0.4, 0.4]) for (const y of [-0.2, 0.2]) tubo(movel, 0.05, 0.06, 'z', [x, y, 0.1], COR.claro); }
  if (tipo === 'R') { tubo(fixo, 0.34, 0.7, 'z', [0, 0, -0.35], cinza); cubo(fixo, [1, 0.9, 0.08], [0, 0, -0.72], cinza); tubo(movel, 0.28, 0.24, 'z', [0, 0, 0.12], cor); cubo(movel, [1.3, 0.22, 0.14], [0.65, 0, 0.16], cor); eixo([0, 0, -0.9], [0, 0, 0.95]); }
  if (tipo === 'P') { pe(-0.2); for (const [t, em] of [[[0.8, 0.44, 0.07], [0, 0, 0.18]], [[0.8, 0.44, 0.07], [0, 0, -0.18]], [[0.8, 0.07, 0.3], [0, 0.185, 0]], [[0.8, 0.07, 0.3], [0, -0.185, 0]]]) cubo(fixo, t, em, cinza); cubo(movel, [2, 0.26, 0.26], [0, 0, 0], cor); cubo(movel, [0.08, 0.5, 0.5], [1, 0, 0], cor); eixo([-1.7, 0, 0], [1.8, 0, 0]); }
  if (tipo === 'H') {
    pe(-0.35); const porca = p.malha(new THREE.CylinderGeometry(0.4, 0.4, 0.36, 6), cinza, vidro); porca.rotation.z = Math.PI / 2; por(fixo, porca); tubo(movel, 0.13, 2.2, 'x', [0, 0, 0], cor);
    const n = Math.round((2.2 / VOLTA) * 24), curva = new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => { const a = (i * Math.PI) / 12; return new THREE.Vector3(-1.1 + (VOLTA * i) / 24, 0.15 * Math.cos(a), 0.15 * Math.sin(a)); }));
    por(movel, p.malha(new THREE.TubeGeometry(curva, n * 2, 0.03, 8), COR.claro)); tubo(movel, 0.34, 0.12, 'x', [1.15, 0, 0], cor); cubo(movel, [0.14, 0.1, 0.36], [1.15, 0, 0.18], COR.laranja); eixo([-1.9, 0, 0], [2, 0, 0]);
  }
  if (tipo === 'C') { pe(-0.22); tubo(fixo, 0.25, 0.8, 'x', [0, 0, 0], cinza, { aberto: true, material: vidro }); tubo(movel, 0.18, 2, 'x', [0, 0, 0], cor); cubo(movel, [0.14, 0.14, 0.6], [1, 0, 0.26], COR.claro); eixo([-1.7, 0, 0], [1.8, 0, 0]); }
  if (tipo === 'U') {
    tubo(fixo, 0.12, 0.5, 'z', [0, 0, -0.62], cinza); cubo(fixo, [0.86, 0.24, 0.1], [0, 0, -0.36], cinza); for (const s of [-1, 1]) cubo(fixo, [0.1, 0.24, 0.5], [s * 0.38, 0, -0.1], cinza);
    tubo(meio, 0.07, 0.9, 'x', [0, 0, 0], COR.laranja); tubo(meio, 0.07, 0.72, 'y', [0, 0, 0], COR.laranja);
    for (const s of [-1, 1]) cubo(movel, [0.24, 0.1, 0.46], [0, s * 0.3, 0.13], cor); cubo(movel, [0.24, 0.7, 0.1], [0, 0, 0.38], cor); tubo(movel, 0.12, 0.7, 'z', [0, 0, 0.76], cor);
  }
  if (tipo === 'E') { cubo(fixo, [2.6, 1.9, 0.08], [0, 0, -0.04], cinza); cubo(movel, [0.6, 0.4, 0.24], [0, 0, 0.12], cor); cubo(movel, [0.12, 0.2, 0.1], [0.34, 0, 0.12], COR.laranja); }
  if (tipo === 'S') { pe(-0.35); por(fixo, p.malha(new THREE.SphereGeometry(0.4, 40, 20, 0, 2 * Math.PI, Math.PI * 0.55, Math.PI * 0.45), cinza, { side: THREE.DoubleSide })).rotation.x = Math.PI / 2; por(movel, p.bola(0.35, cor)); tubo(movel, 0.09, 0.8, 'z', [0, 0, 0.65], cor); cubo(movel, [0.7, 0.12, 0.12], [0.2, 0, 1.05], cor); cubo(movel, [0.12, 0.14, 0.14], [0.56, 0, 1.05], COR.laranja); }
  if (tipo === 'L') { cubo(movel, [0.4, 0.3, 0.12], [0, 0, 0], cor); for (const x of [-1, 1]) for (const y of [-1, 1]) { cubo(movel, [0.06, 0.06, 0.04], [x * 0.28, y * 0.24, 0], cor); tubo(movel, 0.2, 0.02, 'z', [x * 0.42, y * 0.36, 0.06], COR.claro, { material: vidro }); } cubo(movel, [0.1, 0.12, 0.08], [0.24, 0, 0], COR.laranja); }
}

export default function (p) {
  const { COR, THREE } = p; p.piso(8, 20).position.z = -0.83;
  const quadro = new THREE.Group(); [COR.vermelho, COR.turquesa, COR.azul].forEach((c, i) => { const f = [0, 0, 0]; f[i] = 0.42; quadro.add(p.seta([0, 0, 0], f, c, 0.014)); });
  let partes, movimentos = [], sozinha = true, fase = 0;
  const tipo = p.escolha('Tipo de junta', Object.keys(JUNTAS).map((k) => [k, TIPOS[k].nome]), { aoMudar: () => { sozinha = true; fase = 0; montar(); } });
  const faixas = Array.from({ length: 6 }, () => p.faixa('', { min: 0, max: 1, aoMudar: () => { sozinha = false; } }));
  const ll = p.leitura('Graus de liberdade'), lt = p.leitura('Movimentos travados'), lo = p.leitura('Onde aparece'), lm = p.matriz('Matriz da junta');
  function montar() {
    if (partes) for (const g of Object.values(partes)) { g.remove(quadro); g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); p.cena.remove(g); }
    partes = Object.fromEntries(['fixo', 'meio', 'movel'].map((n) => { const g = p.adicionar(new THREE.Group()); g.matrixAutoUpdate = false; return [n, g]; }));
    const [eixo, cursos, onde] = JUNTAS[tipo.valor]; desenhar(p, tipo.valor, partes); partes.movel.add(quadro); movimentos = TIPOS[tipo.valor].simples(eixo);
    faixas.forEach((f, i) => { f.mostrar(i < movimentos.length); if (i < movimentos.length) { const [m, e] = movimentos[i], anda = m === 'P'; f.ajustar({ rotulo: m === 'H' ? `Gira e anda em ${e}` : `${anda ? 'Anda' : 'Gira'} em ${e}`, min: -cursos[i], max: cursos[i], passo: anda ? 0.01 : 1, valor: 0, unidade: anda ? 'm' : '°' }); } });
    ll(`${movimentos.length}`); lt(`${6 - movimentos.length} de 6`); lo(onde);
  }
  p.inicio(() => { sozinha = true; fase = 0; montar(); });
  p.quadro((_, dt) => {
    if (sozinha) { fase += dt; const cursos = JUNTAS[tipo.valor][1]; movimentos.forEach((_, i) => faixas[i].definir(0.8 * cursos[i] * Math.sin(fase * (0.9 + 0.35 * i)))); }
    let M = IDENTIDADE; const q = movimentos.map(([m], i) => faixas[i].valor * (m === 'P' ? 1 : G));
    movimentos.forEach((m, i) => { M = vezes(M, matriz(m, q[i])); if (!i) partes.meio.matrix.set(...M.flat()); });
    partes.movel.matrix.set(...M.flat()); lm(M);
  });
}
