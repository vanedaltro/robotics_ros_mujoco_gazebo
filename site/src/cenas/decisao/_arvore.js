// Árvore de comportamento mínima e o desenho dela. Nó: { tipo: 'seq' | 'alt' | 'folha', nome, x, y, l, filhos, tick, memoria }.
import { quadro } from './_garcom.js';

/** Consulta o nó e anota em `visto` a resposta de cada um que foi perguntado, na ordem. */
export function consultar(no, visto) {
  let r;
  if (no.tipo === 'folha') r = no.tick();
  else {
    const passa = no.tipo === 'seq' ? 'sim' : 'nao'; r = passa;
    for (let i = no.memoria ? no.parou ?? 0 : 0; i < no.filhos.length; i++) { r = consultar(no.filhos[i], visto); if (r !== passa) { no.parou = r === 'fazendo' ? i : 0; break; } }
    if (r === passa) no.parou = 0;
  }
  visto.set(no, r); return r;
}
/** Galho que não foi consultado perde a memória: foi interrompido. */
export function esquecer(no, visto) { if (!visto.has(no)) no.parou = 0; no.filhos?.forEach((f) => esquecer(f, visto)); }

export function desenharArvore(p, raiz) {
  const { COR } = p, q = quadro(p), pinta = new Map(), cor = { sim: COR.turquesa, nao: COR.vermelho, fazendo: COR.amarelo };
  (function monta(no) { no.filhos?.forEach((f) => { q.fio([no.x, no.y], [f.x, f.y]); monta(f); }); pinta.set(no, q.placa(no.tipo === 'folha' ? no.nome : no.tipo === 'seq' ? '→' : '?', no.x, no.y, no.tipo === 'folha' ? no.l ?? 1 : 0.32, 0.26)); })(raiz);
  return (visto) => pinta.forEach((f, no) => f(cor[visto.get(no)] ?? null));
}
