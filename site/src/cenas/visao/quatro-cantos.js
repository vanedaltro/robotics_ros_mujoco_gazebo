import { br } from '../palco.js';

export const descricao = 'Uma câmera voa sobre uma etiqueta quadrada até vê-la de frente, a 40 centímetros. Um painel mostra a imagem: os quatro cantos andam até os lugares desejados.';
export const dica = 'Pela imagem, os cantos andam em linha reta no painel, e a câmera paga a conta: com a etiqueta muito girada, ela sobe antes de descer. Troque para "pela pose" e compare os caminhos.';
export const opcoes = { camera: [0.5, -2.75, 1.35], alvo: [-0.38, 0, 0.55] };

export const DESEJADA = [0, 0, -0.4], H = 1 / 30;
const Q = [[-0.05, -0.05, 0], [0.05, -0.05, 0], [0.05, 0.05, 0], [-0.05, 0.05, 0]], F = 600;
const vezes = (A, B) => A.map((l) => B[0].map((_, j) => l.reduce((s, v, k) => s + v * B[k][j], 0))), aplicar = (A, v) => A.map((l) => l.reduce((s, a, k) => s + a * v[k], 0));
/** Rotação de |w| radianos em torno de w. */
export function girar(w) {
  const a = Math.hypot(...w); if (a < 1e-12) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const [x, y, z] = w.map((v) => v / a), c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [[c + t * x * x, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, c + t * y * y, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, c + t * z * z]];
}
export const ver = (R, C) => Q.map((q) => { const d = q.map((v, i) => v - C[i]), [X, Y, Z] = [0, 1, 2].map((j) => d[0] * R[0][j] + d[1] * R[1][j] + d[2] * R[2][j]); return [X / Z, Y / Z, Z]; });
const ALVO = ver(girar([0, 0, 0]), DESEJADA);

/** Mínimos quadrados J·v = b pelas equações normais, com eliminação de Gauss. */
function resolver(J, b) {
  const n = 6, A = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => J.reduce((s, l) => s + l[i] * l[j], 0)), J.reduce((s, l, k) => s + l[i] * b[k], 0)]);
  for (let i = 0; i < n; i++) {
    let m = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[m][i])) m = k; [A[i], A[m]] = [A[m], A[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j <= n; j++) A[k][j] -= f * A[i][j]; }
  }
  return A.map((l, i) => l[n] / l[i]);
}
export const erro = (R, C) => { const e = ver(R, C).flatMap(([x, y], i) => [x - ALVO[i][0], y - ALVO[i][1]]); return F * Math.sqrt(e.reduce((s, v) => s + v * v, 0) / 8); };
/** Um passo do controle. Devolve [R, C]. */
export function passo(R, C, ganho, pelaPose) {
  if (pelaPose) {
    const a = Math.acos(Math.min(1, Math.max(-1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2))), w = [R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]], n = Math.hypot(...w);
    return [n > 1e-9 ? vezes(R, girar(w.map((v) => (-H * ganho * a * v) / n))) : R, C.map((v, i) => v - H * ganho * (v - DESEJADA[i]))];
  }
  const J = [], b = [];
  ver(R, C).forEach(([x, y, z], i) => { J.push([-1 / z, 0, x / z, x * y, -(1 + x * x), y], [0, -1 / z, y / z, 1 + y * y, -x * y, -x]); b.push(-ganho * (x - ALVO[i][0]), -ganho * (y - ALVO[i][1])); });
  const v = resolver(J, b), anda = aplicar(R, v.slice(0, 3));
  return [vezes(R, girar(v.slice(3).map((e) => H * e))), C.map((e, i) => e + H * anda[i])];
}

export default function (p) {
  const { COR, THREE } = p, cena = ([x, y, z]) => [x, -y, -z], cores = [COR.turquesa, COR.amarelo, COR.azul, COR.laranja];
  p.piso(2, 20); const etiqueta = p.caixote(0.1, 0.1, 0.004, COR.claro); etiqueta.position.z = 0.001; Q.forEach((q, i) => p.bola(0.014, cores[i]).position.set(...cena(q)));
  const piramide = p.linha([], COR.claro, 2.5), raios = Q.map((_, i) => p.linha([], cores[i], 1)), rastro = p.linha([], COR.laranja, 2.5), fantasma = p.linha([], COR.apagado, 1.5);
  const meta = p.rotulo('chegada: 40 cm', [0.16, 0, 0.4], COR.apagado); meta.center.set(0, 0.5);
  // Painel com a imagem, em pé, à esquerda da mesa.
  const px = -0.95, pz = 0.62, E = 1.05 / 640, painel = (x, y) => [px + F * x * E, 0, pz - F * y * E], quadro = [[-320, -240], [320, -240], [320, 240], [-320, 240], [-320, -240]].map(([a, b]) => painel(a / F, b / F));
  p.linha(quadro, COR.claro, 2); p.rotulo('imagem', [px, 0, pz + 0.52]);
  const pontos = cores.map((c) => { const m = p.adicionar(new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), new THREE.MeshBasicMaterial({ color: c }))); return m; }), trilhas = cores.map((c) => p.linha([], c, 1.8));
  ALVO.forEach(([x, y], i) => { const a = p.adicionar(new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 8, 28), new THREE.MeshBasicMaterial({ color: cores[i] }))); a.rotation.x = Math.PI / 2; a.position.set(...painel(x, y)); });

  const refazer = { aoMudar: () => p.recomecar() }; let pelaPose = false, R, C, maximo, caminho, folhas;
  const giro = p.faixa('Etiqueta girada', { min: 0, max: 135, passo: 5, valor: 110, unidade: '°', ...refazer }), ganho = p.faixa('Ganho', { min: 0.5, max: 4, passo: 0.5, valor: 1, unidade: '1/s', ...refazer });
  const troca = p.botao('Corrigindo: pela imagem', () => { pelaPose = !pelaPose; troca.textContent = `Corrigindo: ${pelaPose ? 'pela pose' : 'pela imagem'}`; p.recomecar(); }, { destaque: true });
  const le = p.leitura('Erro na imagem'), la = p.leitura('Altura agora'), lm = p.leitura('Altura máxima');

  const desenhoCamera = (Rot, Pos, l = 0.16) => { const canto = ([a, b]) => cena(aplicar(Rot, [a * l * 0.53, b * l * 0.4, l]).map((v, i) => v + Pos[i])), o = cena(Pos), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(canto); return [o, k[0], k[1], o, k[2], k[1], k[2], k[3], o, k[3], k[0]]; };
  fantasma.pontos(desenhoCamera(girar([0, 0, 0]), DESEJADA));
  function mostrar() {
    const vistos = ver(R, C); piramide.pontos(desenhoCamera(R, C)); raios.forEach((l, i) => l.pontos([cena(C), cena(Q[i])])); rastro.pontos(caminho.map(cena));
    vistos.forEach(([x, y], i) => { pontos[i].position.set(...painel(x, y)); trilhas[i].pontos(folhas.map((f) => painel(...f[i]))); });
    le(`${br(erro(R, C), 1)} px`); la(`${br(-100 * C[2], 0)} cm`); lm(`${br(100 * maximo, 0)} cm`);
  }
  p.inicio(() => { R = girar([0, 0, (giro.valor * Math.PI) / 180]); C = [0.1, -0.06, -0.5]; maximo = 0.5; caminho = [C]; folhas = [ver(R, C)]; mostrar(); });
  p.fisica(H, () => {
    if (erro(R, C) < 0.05) return;
    [R, C] = passo(R, C, ganho.valor, pelaPose); maximo = Math.max(maximo, -C[2]); caminho.push(C); folhas.push(ver(R, C));
  });
  p.quadro((_, dt) => { if (dt > 0) mostrar(); });
}
