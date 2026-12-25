import { etiqueta } from '../embarcado/_comum.js';
import { placa } from './_placas.js';

export const descricao = 'Três aparelhos começam a falar ao mesmo tempo. Cada linha é o número de um deles, bit a bit. Embaixo, o que aparece no fio: zero se alguém manda zero. Quem manda um e lê zero sai da disputa.';
export const dica = 'Mude os números e tente fazer o aparelho C ganhar. O fio sempre termina com o número do vencedor, inteiro.';
export const opcoes = { plano: true, altura: 3.4, alvo: [0, 0, 0], proporcao: 1.7 };

const NB = 11, X = (k) => -1.95 + 0.43 * k, Z = [1.15, 0.6, 0.05, -0.85], RITMO = 1.6; // bits por segundo
const hexa3 = (v) => `0x${v.toString(16).toUpperCase().padStart(3, '0')}`;

export default function (p) {
  const { COR } = p, linhas = Z.map((z) => Array.from({ length: NB }, (_, k) => placa(p, X(k), z, 0.37, 0.4))); ['A', 'B', 'C', 'no fio'].forEach((n, i) => etiqueta(p, n, [-2.85, 0, Z[i]], i === 3 ? COR.laranja : COR.turquesa));
  const ids = [['A', 0x120], ['B', 0x140], ['C', 0x123]].map(([n, valor]) => p.faixa(`Número de ${n}`, { min: 0, max: 0x7ff, passo: 1, valor, aoMudar: () => p.recomecar() })), saidas = [...p.painel.querySelectorAll('output')], lf = p.leitura('No fio'), lq = p.leitura('Ainda na disputa');
  p.quadro((t) => {
    saidas.forEach((o, i) => { o.textContent = hexa3(ids[i].valor); });
    const parado = !p.tocando && t === 0, passo = parado ? NB : Math.min(NB, Math.floor((t * RITMO) % (NB + 5))), b = ids.map((q) => Array.from({ length: NB }, (_, k) => (q.valor >> (NB - 1 - k)) & 1)), fora = [NB, NB, NB]; let fio = 0;
    for (let k = 0; k < NB; k++) {
      const vivos = [0, 1, 2].filter((i) => fora[i] >= k), linha = Math.min(...vivos.map((i) => b[i][k])), ja = k < passo; vivos.forEach((i) => { if (b[i][k] !== linha) fora[i] = k; }); if (ja) fio = 2 * fio + linha;
      [0, 1, 2].forEach((i) => linhas[i][k].pintar(`${b[i][k]}`, !ja ? null : fora[i] === k ? COR.vermelho : fora[i] > k ? COR.turquesa : null)); linhas[3][k].pintar(ja ? `${linha}` : '', ja ? COR.laranja : null);
    }
    const vivos = ['A', 'B', 'C'].filter((_, i) => fora[i] >= passo);
    const iguais = vivos.length > 1 && passo === NB; lf(passo === NB ? hexa3(fio) : `${passo} de ${NB} bits`); lq(iguais ? `${vivos.join(' e ')} empataram: proibido` : vivos.length === 1 ? `só ${vivos[0]}` : vivos.join(', '));
  });
}
