import { br, limitar } from '../palco.js';

export const descricao = 'Um robô dá uma volta em elipse. A odometria termina longe do começo. Uma mola liga o fim ao começo, e o caminho inteiro e os três marcos se acomodam.';
export const dica = 'Laranja é a odometria, branco é a verdade e turquesa é o ajuste. Troque a mola do ciclo pela falsa e a perda por quadrado puro, e veja uma mentira só entortar o mapa.';
export const opcoes = { camera: [0, -6.4, 7.4], alvo: [0, 0.05, 0] };

// Ruídos do capítulo 6.10 (semente 3 do NumPy), em décimos de milímetro: assim a cena repete os números do texto.
const RUIDO_ODO = [408, -511, 84, -114, -91, -43, -404, -46, -173, 665, 45, -71, -56, -134, -211, -78, 96, -48, 192, -40, 5, 309, 109, -101, -37, 108, 387, -54, -49, 200, -177, -58, 177, 116, 18, 134, -566, 204, -192, -334, 55, 140, -89, -215, 5, -11, 281, 149, 39, 222, -41, -185, 117, 117, -43, -157, 46, -499, 138, 98, -328, 12, -193, 151, -407, -183, 142, 231, -432, -100, 66, -122, 318, -238, 71, -210, 281, -4, -74, -344, 336, 151, 151, 228, 70, -128, -160, -160, 274, -292, -119, -64, 45, 115, -250, -346, -1, 243, 151, 43, -63, 59, -49, 163, -159, 27, -22, 109, 45, 510, 300, 299, -408, -68, -122, 107, -456, 235, 213, -260];
const RUIDO_DIST = [-391, -320, 17, 256, 819, -79, 307, 62, 704, 297, 547, -431, -77, -326, 602, 263, -122, -181, 194, -281, -372, 193, 985, -98, -222, -468, -534, 210, 340, 4, 133, 46, 55, -610, -183, 45, -313, -191, -328, -133, 341, -163, -62, 325, 258, 678, -836, 343, -193, 54, 335, 433, 416, 62, 644, -113, -56, 320, -221, 864, 408, 870, -11];

const verdade = Array.from({ length: 61 }, (_, k) => [3 * Math.cos((k * Math.PI) / 30), 2 * Math.sin((k * Math.PI) / 30)]);
const MARCOS = [[0, 0], [2, -1], [-2, 1]], VIES = [0.012, -0.006], N = 126;
const passos = Array.from({ length: 60 }, (_, k) => [0, 1].map((c) => verdade[k + 1][c] - verdade[k][c] + VIES[c] + RUIDO_ODO[2 * k + c] / 1e4));
const distancias = RUIDO_DIST.map((r, i) => { const k = 3 * Math.floor(i / 3), [x, y] = MARCOS[i % 3]; return { k, j: i % 3, d: Math.hypot(verdade[k][0] - x, verdade[k][1] - y) + r / 1e4 }; });

/** Palpite inicial: somar a odometria. Vetor com as posições 1 a 60 e depois os três marcos. */
export function palpite() {
  const z = []; let [x, y] = verdade[0];
  for (const [dx, dy] of passos) z.push(x += dx, y += dy);
  return [...z, 0.1, 0.2, 2.2, -1.2, -1.8, 0.8];
}
const indice = (k) => 2 * (k - 1); // a posição 0 é conhecida e não entra em z
export const posicao = (z, k) => (k === 0 ? verdade[0] : [z[indice(k)], z[indice(k) + 1]]);

/** Uma volta de Gauss–Newton. `ciclo` é a posição que o robô acha que reconheceu (ou null). */
export function ajustar(z, ciclo, robusta) {
  const H = Array.from({ length: N }, () => new Float64Array(N)), g = new Float64Array(N);
  const mola = (termos, r) => { // termos: [índice, derivada]; a perda robusta afrouxa a mola com resíduo grande
    const w = robusta ? 1 / Math.sqrt(1 + r * r) : 1;
    for (const [i, a] of termos) { if (i < 0) continue; g[i] -= w * a * r; for (const [j, b] of termos) if (j >= 0) H[i][j] += w * a * b; }
  };
  for (let k = 0; k < 60; k++) { const a = posicao(z, k), b = posicao(z, k + 1); for (const c of [0, 1]) mola([[indice(k + 1) + c, 50], [indice(k) + c, -50]], (b[c] - a[c] - passos[k][c]) * 50); }
  for (const { k, j, d } of distancias) {
    const [x, y] = posicao(z, k), m = 120 + 2 * j, dx = x - z[m], dy = y - z[m + 1], n = Math.hypot(dx, dy), i = indice(k);
    mola([[i, (25 * dx) / n], [i + 1, (25 * dy) / n], [m, (-25 * dx) / n], [m + 1, (-25 * dy) / n]], 25 * (n - d));
  }
  if (ciclo !== null) { const a = posicao(z, ciclo), b = posicao(z, 60); for (const c of [0, 1]) mola([[indice(60) + c, 1 / 0.03], [indice(ciclo) + c, -1 / 0.03]], (b[c] - a[c]) / 0.03); }
  // Eliminação de Gauss: H é simétrica e positiva.
  for (let i = 0; i < N; i++) for (let l = i + 1; l < N; l++) {
    const f = H[l][i] / H[i][i];
    if (f === 0) continue;
    for (let c = i; c < N; c++) H[l][c] -= f * H[i][c];
    g[l] -= f * g[i];
  }
  const d = new Float64Array(N);
  for (let i = N - 1; i >= 0; i--) { let s = g[i]; for (let c = i + 1; c < N; c++) s -= H[i][c] * d[c]; d[i] = s / H[i][i]; }
  return z.map((v, i) => v + d[i]);
}
export function erros(z) {
  const e = verdade.map(([x, y], k) => { const [a, b] = posicao(z, k); return Math.hypot(a - x, b - y); });
  return { fim: e[60], pior: Math.max(...e) };
}

const CICLOS = [['certa', 0], ['nenhuma', null], ['falsa', 30]], VOLTA = 5; // s para dar a volta

export default function (p) {
  const { COR } = p;
  p.piso(16, 32).position.z = -0.01;
  const em = (z) => ([x, y]) => [x, y, z];
  p.linha(verdade.map(em(0.01)), COR.claro, 2);
  const odo = p.linha([], COR.laranja, 3), ajuste = p.linha([], COR.turquesa, 4), mola = p.linha([], COR.amarelo, 4);
  const robo = p.caixote(0.3, 0.22, 0.2, COR.claro), largada = p.bola(0.09, COR.claro); largada.position.set(3, 0, 0.05);
  p.rotulo('partida', [3.45, 0, 0.1], COR.claro);
  const postes = MARCOS.map(([x, y]) => { p.malha(new p.THREE.CylinderGeometry(0.05, 0.05, 0.6, 16).rotateX(Math.PI / 2), COR.claro).position.set(x, y, 0.3); return p.malha(new p.THREE.TorusGeometry(0.16, 0.035, 10, 32), COR.turquesa); });
  p.rotulo('marco', [0, 0, 0.8], COR.claro);
  const nomeMola = p.rotulo('', [0, 0, 0], COR.amarelo);

  let qual = 0, robusta = true, z, vista;
  const inicial = palpite(), solto = () => { z = inicial; vista = [...inicial]; };
  const bCiclo = p.botao('', () => { qual = (qual + 1) % 3; solto(); rotular(); }, { destaque: true });
  const bPerda = p.botao('', () => { robusta = !robusta; solto(); rotular(); });
  const rotular = () => { bCiclo.textContent = `Mola do ciclo: ${CICLOS[qual][0]}`; bPerda.textContent = `Perda: ${robusta ? 'robusta' : 'quadrado puro'}`; };
  const fim = p.leitura('Erro no fim'), pior = p.leitura('Pior erro da volta');

  p.inicio(() => { solto(); rotular(); });
  let relogio = 0;
  p.quadro((t, dt) => {
    const k = limitar(Math.floor((60 * t) / VOLTA), 0, 60), pronto = k === 60;
    odo.pontos(Array.from({ length: k + 1 }, (_, i) => em(0.02)(posicao(inicial, i))));
    robo.position.set(...verdade[k], 0.12); robo.rotation.z = Math.atan2(2 * Math.cos((k * Math.PI) / 30), -3 * Math.sin((k * Math.PI) / 30));
    const ciclo = CICLOS[qual][1];
    relogio += dt;
    // Uma volta de Gauss–Newton a cada 0,3 s: dá para ver o caminho se acomodar. Pausada, resolve de uma vez.
    if (pronto) for (let n = p.tocando ? (relogio > 0.3 ? 1 : 0) : 20; n > 0; n--) { z = ajustar(z, ciclo, robusta); relogio = 0; }
    const f = p.tocando ? 1 - Math.exp(-7 * dt) : 1;
    vista = vista.map((v, i) => v + f * (z[i] - v));
    ajuste.pontos(pronto ? Array.from({ length: 61 }, (_, i) => em(0.04)(posicao(vista, i))) : []);
    postes.forEach((o, j) => { o.position.set(vista[120 + 2 * j], vista[121 + 2 * j], 0.05); });
    mola.pontos(pronto && ciclo !== null ? [em(0.08)(posicao(vista, 60)), em(0.08)(posicao(vista, ciclo))] : []);
    nomeMola.visible = pronto && ciclo === 30; nomeMola.texto('“já estive aqui” (mentira)'); nomeMola.position.set(posicao(vista, 30)[0] + 0.6, posicao(vista, 30)[1], 0.5);
    const e = erros(pronto ? vista : inicial);
    fim(pronto ? `${br(e.fim, 3)} m` : 'dando a volta…'); pior(`${br(e.pior, 3)} m`);
  });
}
