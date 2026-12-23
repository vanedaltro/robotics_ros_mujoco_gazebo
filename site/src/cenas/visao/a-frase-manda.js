import { tocar } from './aluno-e-professor.js';
import { FRASES } from './_dados-imitacao.js';

export const descricao = 'Um copo e uma caixa na mesa, sempre nos mesmos lugares. O leitor troca a frase e a mesma rede leva o braço até a peça pedida.';
export const dica = 'A mesa, a foto inicial e os pesos da rede são iguais. Só a frase muda, e o braço vai para outro lugar.';
export const opcoes = { camera: [1.12, -0.88, 0.66], alvo: [0.1, -0.06, 0.25], proporcao: 1.45 };

export default function (p) { tocar(p, FRASES, { classes: [0, 1], nomes: FRASES.map((f) => f.frase), prefixo: 'Frase', legenda: (k) => `“${FRASES[k].frase}”` }); }
