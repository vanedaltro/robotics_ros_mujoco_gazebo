// O detector do capítulo 11.2 em JavaScript: a mesma foto inventada e a mesma rede do programa em Python.
import { PESOS } from './_pesos-detector.js';

export const LADO = 64, CASAS = 16, PASSO = 4;
const CAMADAS = [[1, 8, 3, 1], [8, 16, 3, 2], [16, 16, 3, 2], [16, 16, 3, 1], [16, 16, 3, 1], [16, 4, 1, 1]]; // entradas, saídas, filtro, passo

/** Pesos de 8 bits → [{ pesos, vieses }] por camada. */
export function carregar(nome) {
  const { escalas, dados } = PESOS[nome], bytes = Int8Array.from(atob(dados), (c) => c.charCodeAt(0)); let k = 0;
  const pegar = (n, escala) => Float32Array.from(bytes.subarray(k, (k += n)), (v) => v * escala);
  return CAMADAS.map(([e, s, f], i) => ({ pesos: pegar(e * s * f * f, escalas[2 * i]), vieses: pegar(s, escalas[2 * i + 1]) }));
}

export function convoluir(x, n, [entradas, saidas, f, passo], { pesos, vieses }, cortar) {
  const m = Math.ceil(n / passo), borda = (f - 1) / 2, y = new Float32Array(saidas * m * m);
  for (let s = 0; s < saidas; s++) for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
    let soma = vieses[s];
    for (let a = 0; a < f; a++) {
      const linha = i * passo + a - borda; if (linha < 0 || linha >= n) continue;
      for (let b = 0; b < f; b++) {
        const coluna = j * passo + b - borda; if (coluna < 0 || coluna >= n) continue;
        for (let e = 0; e < entradas; e++) soma += pesos[((s * entradas + e) * f + a) * f + b] * x[(e * n + linha) * n + coluna];
      }
    }
    y[(s * m + i) * m + j] = cortar && soma < 0 ? 0 : soma;
  }
  return [y, m];
}
/** Foto de 64 × 64 → 4 mapas de 16 × 16: copo, caixa, ajuste em u e em v. */
export function passar(rede, foto) {
  let x = foto, n = LADO;
  CAMADAS.forEach((c, i) => { [x, n] = convoluir(x, n, c, rede[i], i < CAMADAS.length - 1); });
  return x;
}
export const confianca = (saida, classe, i, j) => 1 / (1 + Math.exp(-saida[(classe * CASAS + i) * CASAS + j]));

/** Picos do mapa acima do limiar: [{ classe, u, v, c }]. */
export function achar(saida, limiar) {
  const achados = [];
  for (let classe = 0; classe < 2; classe++) for (let i = 0; i < CASAS; i++) for (let j = 0; j < CASAS; j++) {
    const c = confianca(saida, classe, i, j); if (c <= limiar) continue;
    let pico = true;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (i + a >= 0 && i + a < CASAS && j + b >= 0 && j + b < CASAS && confianca(saida, classe, i + a, j + b) > c) pico = false;
    const k = i * CASAS + j, m = CASAS * CASAS;
    if (pico) achados.push({ classe, u: PASSO * (j + 0.5 + saida[2 * m + k]), v: PASSO * (i + 0.5 + saida[3 * m + k]), c });
  }
  return achados;
}

/** Desenha a bancada. objetos = [{ tipo: 'copo' | 'caixa' | 'caneta', u, v, tamanho, giro, tom }]. */
export function fotografar(foto, objetos, { fundo = 0.28, luz = 1, sombra = 0, direcao = 0 }, s) {
  for (let l = 0; l < LADO; l++) for (let c = 0; c < LADO; c++) {
    const U = c + 0.5, V = l + 0.5; let tom = fundo;
    const pintar = (distancia, t) => { const d = Math.min(1, Math.max(0, 0.5 - distancia)); tom += d * (t - tom); };
    for (const o of objetos) {
      const x = U - o.u, y = V - o.v;
      if (o.tipo === 'copo') { const r = Math.hypot(x, y); pintar(r - o.tamanho, o.tom); pintar(r - o.tamanho + 2.5, 0.35 * o.tom); continue; }
      const [a, b] = o.tipo === 'caixa' ? [o.tamanho, 0.8 * o.tamanho] : [14, 1.2], co = Math.cos(o.giro), si = Math.sin(o.giro);
      pintar(Math.max(Math.abs(x * co + y * si) - a, Math.abs(-x * si + y * co) - b), o.tom);
    }
    const rampa = ((U - 32) * Math.cos(direcao) + (V - 32) * Math.sin(direcao)) / 32;
    foto[l * LADO + c] = Math.min(1, Math.max(0, tom * luz * (1 + sombra * rampa) + s.normal(0, 0.02)));
  }
  return foto;
}
