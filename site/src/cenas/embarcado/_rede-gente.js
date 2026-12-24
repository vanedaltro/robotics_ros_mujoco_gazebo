// O YOLO de bolso do capítulo 9.11, com os mesmos inteiros da placa. Os pesos saem de exemplos/yolo-esp32/quantizar.py.
export const LARGURA = 128, ALTURA = 96, COLUNAS = 8, LINHAS = 6;

/** [tipo, canais que saem, passo], na ordem. "cheia" e "fundo" olham 3 x 3; "ponto" olha 1 x 1 em todos os canais. */
export const PLANTA = [['cheia', 16, 2],
  ['fundo', 16, 2], ['ponto', 32, 1], ['fundo', 32, 1], ['ponto', 48, 1], ['fundo', 48, 2], ['ponto', 96, 1],
  ['fundo', 96, 1], ['ponto', 96, 1], ['fundo', 96, 2], ['ponto', 176, 1], ['fundo', 176, 1], ['ponto', 176, 1],
  ['fundo', 176, 1], ['ponto', 176, 1], ['fundo', 176, 1], ['ponto', 176, 1]];

/** Tamanho, contas e memória de cada camada. */
export function medidas() {
  let w = LARGURA, h = ALTURA, entra = 1;
  return PLANTA.map(([tipo, sai, passo]) => {
    const m = { tipo, entra, sai, passo, we: w, he: h }; w /= passo; h /= passo; entra = sai;
    const pesos = tipo === 'ponto' ? m.entra * sai : 9 * sai;
    return { ...m, w, h, pesos, contas: pesos * w * h, bytes: w * h * sai };
  });
}

export async function carregarRede(base) {
  const r = await fetch(`${base}/modelos/yolo-esp32.bin`);
  if (!r.ok) throw new Error(`pesos do YOLO: ${r.status}`);
  return montarRede(await r.arrayBuffer());
}

/** Arquivo: por camada, viés, multiplicador (int32), deslocamento e pesos (bytes); no fim, viés, escala (float32) e pesos. */
export function montarRede(dados) {
  let i = 0;
  const ler = (Tipo, n) => { const v = new Tipo(dados.slice(i, i + n * Tipo.BYTES_PER_ELEMENT)); i += n * Tipo.BYTES_PER_ELEMENT; return v; };
  const camadas = medidas().map((m) => ({ ...m, vies: ler(Int32Array, m.sai), mult: ler(Int32Array, m.sai), desloca: ler(Uint8Array, m.sai), p: ler(Int8Array, m.pesos), y: new Uint8Array(m.bytes) }));
  const n = camadas.at(-1).sai, fim = { vies: ler(Int32Array, 5), escala: ler(Float32Array, 5), p: ler(Int8Array, 5 * n) };
  return { camadas, fim, saida: new Float32Array(5 * COLUNAS * LINHAS) };
}

/** Metade alta do produto de dois números de 32 bits, sem perder nenhum bit. */
function metadeAlta(a, b) {
  const ah = a >> 16, al = a & 65535, bh = b >>> 16, bl = b & 65535;
  const m = ah * bl + Math.floor((al * bl) / 65536), c = Math.floor(m / 65536);
  return ah * bh + c + Math.floor((al * bh + (m - c * 65536)) / 65536);
}

/** foto: 12.288 bytes em cinza. Devolve os 240 números, iguais aos da placa. */
export function rodarRede({ camadas, fim, saida }, foto) {
  let x = foto;
  for (const { tipo, entra, sai, passo, we, he, w, h, p, vies, mult, desloca, y } of camadas) {
    const fora = tipo === 'cheia' ? 128 : 0;
    for (let k = 0; k < sai; k++) {
      const d = desloca[k], meio = 1 << (d - 1), m = mult[k], v = vies[k];
      for (let j = 0, o = k; j < h; j++) for (let i = 0; i < w; i++, o += sai) {
        let s = v;
        if (tipo === 'ponto') { const a = (j * w + i) * entra, b = k * entra; for (let c = 0; c < entra; c++) s += x[a + c] * p[b + c]; }
        else {
          const canal = tipo === 'cheia' ? 0 : k, cx = i * passo, cy = j * passo;
          for (let q = 0; q < 9; q++) { const px = cx + (q % 3) - 1, py = cy + ((q / 3) | 0) - 1; s += (px >= 0 && py >= 0 && px < we && py < he ? x[(py * we + px) * entra + canal] : fora) * p[k * 9 + q]; }
        }
        const r = (metadeAlta(s * 8, m) + meio) >> d;
        y[o] = r < 0 ? 0 : r > 255 ? 255 : r;
      }
    }
    x = y;
  }
  const n = camadas.at(-1).sai, N = COLUNAS * LINHAS;
  for (let k = 0; k < 5; k++) for (let i = 0; i < N; i++) { let s = fim.vies[k]; for (let c = 0; c < n; c++) s += x[i * n + c] * fim.p[k * n + c]; saida[k * N + i] = Math.fround(s) * fim.escala[k]; }
  return saida;
}

const sigmoide = (v) => 1 / (1 + Math.exp(-v));
const area = (c) => (c.x1 - c.x0) * (c.y1 - c.y0);
export function iou(a, b) {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w <= 0 || h <= 0 ? 0 : (w * h) / (area(a) + area(b) - w * h);
}

/** As 48 células viram caixas; das que se sobrepõem, fica a de maior nota. */
export function lerCaixas(s, limiar) {
  const N = COLUNAS * LINHAS, todas = [];
  for (let i = 0; i < N; i++) {
    const nota = sigmoide(s[i]);
    if (nota < limiar) continue;
    const x = ((i % COLUNAS) + 2 * sigmoide(s[N + i]) - 0.5) / COLUNAS, y = (Math.floor(i / COLUNAS) + 2 * sigmoide(s[2 * N + i]) - 0.5) / LINHAS;
    const w = sigmoide(s[3 * N + i]) / 2, h = sigmoide(s[4 * N + i]) / 2;
    todas.push({ nota, x0: x - w, y0: y - h, x1: x + w, y1: y + h, celula: i });
  }
  return todas.sort((a, b) => b.nota - a.nota).reduce((ficam, c) => (ficam.every((f) => iou(f, c) <= 0.5) ? [...ficam, c] : ficam), []);
}
export const notas = (s) => Array.from({ length: COLUNAS * LINHAS }, (_, i) => sigmoide(s[i]));
