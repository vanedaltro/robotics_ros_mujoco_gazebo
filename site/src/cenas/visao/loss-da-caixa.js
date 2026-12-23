import { br } from '../palco.js';
import { contorno, iou } from './_yolo.js';

export const descricao = 'Uma caixa laranja, o palpite, desce a loss até a caixa turquesa, a resposta certa. Embaixo, a curva mostra o valor da loss para cada posição horizontal do palpite, com uma bola na posição atual.';
export const dica = 'Comece com IoU e o palpite longe: a curva é plana e a caixa não sai do lugar. Troque para CIoU e veja aparecer uma ladeira até o alvo.';
export const opcoes = { plano: true, altura: 3.9, alvo: [0, 0, -0.35], proporcao: 1.1 };

export const CERTA = [40, 32, 20, 12];
/** CIoU = IoU − distância entre centros − diferença de formato. */
export function ciou(a, b) {
  const s = iou(a, b), fora = (k) => Math.max(a[k] + a[k + 2] / 2, b[k] + b[k + 2] / 2) - Math.min(a[k] - a[k + 2] / 2, b[k] - b[k + 2] / 2), longe = ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / (fora(0) ** 2 + fora(1) ** 2);
  const forma = (4 / Math.PI ** 2) * (Math.atan(a[2] / a[3]) - Math.atan(b[2] / b[3])) ** 2; return s - longe - (forma / (1 - s + forma + 1e-9)) * forma;
}
export const LOSS = {
  'soma dos erros (v1)': (c) => 5 * (((c[0] - CERTA[0]) / 8) ** 2 + ((c[1] - CERTA[1]) / 8) ** 2) + 5 * ((Math.sqrt(c[2] / 64) - Math.sqrt(CERTA[2] / 64)) ** 2 + (Math.sqrt(c[3] / 64) - Math.sqrt(CERTA[3] / 64)) ** 2),
  '1 − IoU': (c) => 1 - iou(c, CERTA), '1 − CIoU': (c) => 1 - ciou(c, CERTA),
};
/** Um passo do Adam com derivada numérica. */
export function passo(e, f) {
  e.n++; const g = e.c.map((_, k) => { const a = [...e.c], b = [...e.c]; a[k] += 1e-4; b[k] -= 1e-4; return (f(a) - f(b)) / 2e-4; });
  e.c = e.c.map((v, k) => { e.m[k] = 0.9 * e.m[k] + 0.1 * g[k]; e.v[k] = 0.999 * e.v[k] + 0.001 * g[k] ** 2; return Math.max(k > 1 ? 1 : 0, v - (0.5 * (e.m[k] / (1 - 0.9 ** e.n))) / (Math.sqrt(e.v[k] / (1 - 0.999 ** e.n)) + 1e-8)); });
}
export const novo = (u) => ({ c: [u, 20 + Math.min(8, Math.max(0, u - 14) / 2), 14, 18], m: [0, 0, 0, 0], v: [0, 0, 0, 0], n: 0 });

export default function (p) {
  const { COR } = p, L = 2.6, CZ = 0.25, nomes = Object.keys(LOSS), px = (u) => ((u - 32) * L) / 64, pz = (v) => CZ + ((32 - v) * L) / 64, BASE = -2.05, ALTO = 0.85;
  p.linha([[-L / 2, 0, CZ - L / 2], [L / 2, 0, CZ - L / 2], [L / 2, 0, CZ + L / 2], [-L / 2, 0, CZ + L / 2], [-L / 2, 0, CZ - L / 2]], COR.risco, 1.5);
  p.linha(contorno(CERTA, 0, CZ, L), COR.turquesa, 4); p.rotulo('certa', [px(40), 0, pz(42)], COR.turquesa);
  const palpite = p.linha([], COR.laranja, 4), rastro = p.linha([], COR.amarelo, 2), nome = p.rotulo('palpite', [0, 0, 0], COR.laranja), curva = p.linha([], COR.claro, 2.5), bola = p.bola(0.055, COR.laranja);
  p.linha([[-L / 2, 0, BASE], [L / 2, 0, BASE]], COR.risco, 1.5); p.rotulo('loss em cada posição', [0, 0, BASE - 0.13], COR.apagado);

  let qual = 1, e, trilha;
  const inicio = p.faixa('Palpite começa em', { min: 8, max: 40, passo: 1, valor: 14, unidade: 'px', aoMudar: () => p.recomecar() });
  const troca = p.botao(`Loss: ${nomes[1]}`, () => { qual = (qual + 1) % 3; troca.textContent = `Loss: ${nomes[qual]}`; p.recomecar(); }, { destaque: true });
  const li = p.leitura('IoU'), ll = p.leitura('Loss'), ln = p.leitura('Passos');
  function mostrar() {
    const f = LOSS[nomes[qual]], ys = Array.from({ length: 113 }, (_, k) => f([4 + k / 2, ...e.c.slice(1)])), piso = Math.min(...ys), teto = Math.max(...ys), z = (v) => BASE + 0.08 + (ALTO * (v - piso)) / (teto - piso);
    curva.pontos(ys.map((y, k) => [px(4 + k / 2), 0, z(y)])); bola.position.set(px(e.c[0]), -0.1, z(f(e.c)));
    palpite.pontos(contorno(e.c, 0, CZ, L, -0.05)); rastro.pontos(trilha.map(([u, v]) => [px(u), -0.03, pz(v)])); nome.position.set(px(e.c[0]), 0, pz(e.c[1] - e.c[3] / 2) + 0.12);
    li(br(iou(e.c, CERTA), 2)); ll(br(f(e.c), 2)); ln(br(e.n, 0));
  }
  p.inicio(() => { e = novo(inicio.valor); trilha = [e.c]; mostrar(); });
  p.fisica(0.03, () => { if (p.tempo < 0.8 || e.n >= 200) return; passo(e, LOSS[nomes[qual]]); trilha.push(e.c); });
  p.quadro((_, dt) => { if (dt > 0) mostrar(); });
}
