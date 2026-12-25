import { consultar, desenharArvore } from './_arvore.js';

export const descricao = 'Uma árvore para passar por uma porta, com quatro folhas. Você escolhe a resposta de cada folha, e a árvore acende só os nós que foram consultados.';
export const dica = 'Comece com a porta fechada. Mude "abrir" para sim, depois para não, e siga a resposta até a raiz. O apagado não foi perguntado.';
export const opcoes = { camera: [-0.2, -1.7, 5.2], alvo: [-0.2, 0.02, 0], proporcao: 1.75, girar: false };
export const estatica = true;

const NOME = { sim: 'sim', nao: 'não', fazendo: 'fazendo' }, TRES = Object.entries(NOME);

export default function (p) {
  const pega = {}, f = (nome, x, y, l) => ({ tipo: 'folha', nome, x, y, l, tick: () => pega[nome].valor });
  const raiz = { tipo: 'alt', x: 0.3, y: 1.1, filhos: [{ tipo: 'seq', x: -0.45, y: 0.45, filhos: [{ tipo: 'alt', x: -1.05, y: -0.25, filhos: [f('está aberta?', -1.55, -1.0, 1.0), f('abrir', -0.5, -1.0, 0.7)] }, f('passar', 0.35, -0.25, 0.75)] }, f('pedir ajuda', 1.4, 0.45, 1.0)] };
  const pintar = desenharArvore(p, raiz); p.rotulo('raiz', [0.95, 1.1, 0.1], p.COR.apagado);
  [['está aberta?', 'nao', TRES.slice(0, 2)], ['abrir', 'fazendo', TRES], ['passar', 'sim', TRES], ['pedir ajuda', 'sim', TRES]].forEach(([n, valor, op]) => { pega[n] = p.escolha(n[0].toUpperCase() + n.slice(1), op, { valor, aoMudar: mostrar }); });
  const lr = p.leitura('A árvore responde'), lq = p.leitura('Folhas consultadas, em ordem');
  function mostrar() { const visto = new Map(), r = consultar(raiz, visto); pintar(visto); lr(NOME[r]); lq([...visto.keys()].filter((n) => n.tipo === 'folha').map((n) => n.nome).join(', ')); p.desenhar(); }
  mostrar();
}
