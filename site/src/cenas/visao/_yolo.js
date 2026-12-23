// O mini-YOLO do capítulo 11.3 em JavaScript: a mesma rede, a mesma leitura da saída e a mesma loss do Python.
import { convoluir } from './_detector.js';
import { FILME, FOTOS, PESOS } from './_dados-yolo.js';

export const LADO = 64, GRADE = 8, PASSO = 8, NOMES = ['copo', 'caixa'];
const camadas = (saidas) => [[1, 8, 3, 1], [8, 16, 3, 2], [16, 24, 3, 2], [24, 24, 3, 2], [24, 24, 3, 1], [24, 24, 3, 1], [24, saidas, 1, 1]];
const bytes = (texto) => Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));

export const fotos = FOTOS.map(({ dados, objetos }) => ({ foto: Float32Array.from(bytes(dados), (v) => v / 255), objetos }));
/** Respostas da rede do YOLOv1 para as duas primeiras fotos, em 13 momentos do treino. */
export const filme = FILME.map(({ volta, escala, dados }) => { const t = Float32Array.from(new Int8Array(bytes(dados).buffer), (v) => v * escala); return { volta, saidas: [t.subarray(0, 448), t.subarray(448)] }; });

export function carregar(nome) {
  const { escalas, dados } = PESOS[nome], q = new Int8Array(bytes(dados).buffer), formato = camadas(nome === 'v1' ? 7 : 6); let k = 0;
  const pegar = (n, e) => Float32Array.from(q.subarray(k, (k += n)), (v) => v * e);
  return formato.map((c, i) => ({ c, pesos: pegar(c[0] * c[1] * c[2] ** 2, escalas[2 * i]), vieses: pegar(c[1], escalas[2 * i + 1]) }));
}
/** Foto → a resposta de cada camada: [{ x, n, mapas }]. A última é a saída. */
export function passar(rede, foto) {
  let x = foto, n = LADO;
  return rede.map((r, i) => { [x, n] = convoluir(x, n, r.c, r, i < rede.length - 1); return { x, n, mapas: r.c[1] }; });
}

const sig = (v) => 1 / (1 + Math.exp(-v)), mais = (v) => 8 * Math.log1p(Math.exp(v)); // distância até a borda, sempre positiva
/** Saída → 64 respostas { i, j, caixa: [u, v, largura, altura], conf, classe, nota, s }. */
export function abrir(saida, tipo = 'v1') {
  return Array.from({ length: 64 }, (_, k) => {
    const i = Math.floor(k / 8), j = k % 8, s = Array.from({ length: saida.length / 64 }, (_, c) => saida[64 * c + k]);
    if (tipo === 'v1') { const classe = s[6] > s[5] ? 1 : 0; return { i, j, s, conf: s[4], classe, nota: s[4] * s[5 + classe], caixa: [(j + s[0]) * 8, (i + s[1]) * 8, 64 * Math.max(0, s[2]) ** 2, 64 * Math.max(0, s[3]) ** 2] }; }
    const [e, t, d, b] = s.slice(0, 4).map(mais), classe = s[5] > s[4] ? 1 : 0; return { i, j, s, classe, notas: [sig(s[4]), sig(s[5])], nota: sig(s[4 + classe]), caixa: [8 * j + 4 + (d - e) / 2, 8 * i + 4 + (b - t) / 2, e + d, t + b] };
  });
}
export function iou(a, b) {
  const lado = (k) => Math.max(0, Math.min(a[k] + a[k + 2] / 2, b[k] + b[k + 2] / 2) - Math.max(a[k] - a[k + 2] / 2, b[k] - b[k + 2] / 2)), c = lado(0) * lado(1);
  return c / (a[2] * a[3] + b[2] * b[3] - c + 1e-9);
}
/** Supressão de não máximos: devolve as que ficam. */
export function semRepetir(caixas, limite = 0.5) {
  const ficam = [];
  for (const c of [...caixas].sort((a, b) => b.nota - a.nota)) if (ficam.every((f) => f.classe !== c.classe || iou(f.caixa, c.caixa) < limite)) ficam.push(c);
  return ficam;
}
/** As cinco contas do YOLOv1 para uma foto. */
export function perdaV1(saida, objetos) {
  const r = abrir(saida), p = [0, 0, 0, 0, 0], cheias = new Set();
  for (const [classe, u, v, l, a] of objetos) {
    const k = 8 * Math.floor(v / 8) + Math.floor(u / 8), { caixa, s, conf } = r[k]; cheias.add(k);
    p[0] += 5 * (((caixa[0] - u) / 8) ** 2 + ((caixa[1] - v) / 8) ** 2); p[1] += 5 * ((s[2] - Math.sqrt(l / 64)) ** 2 + (s[3] - Math.sqrt(a / 64)) ** 2);
    p[2] += (conf - iou(caixa, [u, v, l, a])) ** 2; p[4] += (s[5] - (classe === 0)) ** 2 + (s[6] - (classe === 1)) ** 2;
  }
  r.forEach(({ conf }, k) => { if (!cheias.has(k)) p[3] += 0.5 * conf ** 2; });
  return p;
}
/** Células que respondem por um objeto na regra moderna: as de maior nota^0,5 × IoU^6 com o centro dentro dele. */
export function escolher(respostas, [classe, u, v, l, a], quantas) {
  return respostas.filter(({ i, j }) => Math.abs(8 * j + 4 - u) < l / 2 && Math.abs(8 * i + 4 - v) < a / 2).map((r) => ({ r, acordo: Math.sqrt(r.notas[classe]) * iou(r.caixa, [u, v, l, a]) ** 6 })).sort((x, y) => y.acordo - x.acordo).slice(0, quantas).map(({ r }) => r);
}

/** Quadro com uma imagem em tons: pintar((linha, coluna) => [r, g, b] de 0 a 1). */
export function quadro(p, n, lado, extra = {}) {
  const { THREE } = p, px = new Uint8Array(4 * n * n).fill(255), t = new THREE.DataTexture(px, n, n); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; p.limpezas.push(() => t.dispose());
  const q = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), new THREE.MeshBasicMaterial({ map: t, side: 2, ...extra }))); q.rotation.x = Math.PI / 2;
  q.pintar = (f) => { for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) { const k = 4 * ((n - 1 - l) * n + c), v = f(l, c); px[k] = 255 * v[0]; px[k + 1] = 255 * v[1]; px[k + 2] = 255 * v[2]; } t.needsUpdate = true; };
  return q;
}
/** Contorno de uma caixa [u, v, l, a] sobre uma foto de lado `lado` centrada em (cx, cz). */
export const contorno = ([u, v, l, a], cx, cz, lado, y = -0.02) => { const e = lado / 64, X = (q) => cx + (Math.min(64, Math.max(0, q)) - 32) * e, Z = (q) => cz + (32 - Math.min(64, Math.max(0, q))) * e; return [[u - l / 2, v - a / 2], [u + l / 2, v - a / 2], [u + l / 2, v + a / 2], [u - l / 2, v + a / 2], [u - l / 2, v - a / 2]].map(([a1, b1]) => [X(a1), y, Z(b1)]); };
