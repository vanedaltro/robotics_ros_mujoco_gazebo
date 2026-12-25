import { br } from '../palco.js';
import { consultar, desenharArvore, esquecer } from './_arvore.js';
import { Mundo, montar } from './_garcom.js';

export const descricao = 'O mesmo robô garçom, agora decidido por uma árvore. A cada instante, os nós consultados acendem: verde para sim, vermelho para não e amarelo para fazendo. Os outros ficam apagados.';
export const dica = 'Derrube o copo: ele volta para buscar. Ligue a memória e derrube de novo. Feche a porta e veja a árvore cair no último galho.';
export const opcoes = { camera: [0, -2.6, 6.95], alvo: [0, 0.08, 0], proporcao: 1.2, girar: false };

export default function (p) {
  const m = new Mundo(), desenhar = montar(p, m), f = (nome, x, y, l, tick) => ({ tipo: 'folha', nome, x, y, l, tick }), sn = (v) => (v ? 'sim' : 'nao');
  const servico = { tipo: 'seq', x: 0.62, y: -0.55, filhos: [
    { tipo: 'alt', x: -0.05, y: -0.92, filhos: [f('tenho o copo?', -0.75, -1.3, 1.0, () => sn(m.copo)), { tipo: 'seq', x: 0.3, y: -1.3, filhos: [f('ir à cozinha', -0.2, -1.72, 0.9, () => m.ir('cozinha')), f('pegar', 0.68, -1.72, 0.6, () => m.pegar())] }] },
    f('ir à sala', 1.08, -1.3, 0.72, () => m.ir('sala')), f('entregar', 1.86, -1.3, 0.72, () => m.entregar())] };
  let ajuda = false; const raiz = { tipo: 'alt', x: 0, y: -0.12, filhos: [
    { tipo: 'seq', x: -1.6, y: -0.55, filhos: [f('bateria baixa?', -1.78, -0.98, 1.04, () => sn(m.precisa)), f('carregar', -1.36, -1.72, 0.76, () => { const r = m.ir('base'); return r === 'sim' ? m.carregar() : r; })] },
    servico, f('pedir ajuda', 1.8, -0.55, 0.9, () => { ajuda = true; return 'fazendo'; })] };
  const pintar = desenharArvore(p, raiz); let visto = new Map(), antes;
  p.botao('Derrubar o copo', () => m.derrubar(), { destaque: true });
  const bp = p.botao('Fechar a porta', () => { m.porta = !m.porta; bp.textContent = m.porta ? 'Fechar a porta' : 'Abrir a porta'; }); p.botao('Gastar a bateria', () => { m.bateria = Math.min(m.bateria, 24); });
  p.escolha('Serviço', [['r', 'reativo'], ['m', 'com memória']], { aoMudar: (v) => { servico.memoria = v === 'm'; servico.parou = 0; } });
  const lf = p.leitura('Fazendo agora'), lb = p.leitura('Bateria'), lc = p.leitura('Copos entregues'), lv = p.leitura('Entregas de vento');
  p.inicio(() => { m.zerar(); bp.textContent = 'Fechar a porta'; visto = new Map(); esquecer(raiz, visto); antes = null; ajuda = false; });
  p.fisica(0.01, (h) => {
    m.sentir(h); ajuda = false; const agora = new Map(); consultar(raiz, agora); esquecer(raiz, agora); const folha = [...agora].find(([n, r]) => n.tipo === 'folha' && r === 'fazendo')?.[0];
    // Trocou de ação: o relógio da anterior zera. O último tick de um serviço completo não é mostrado, para a tela não piscar.
    if (folha && folha !== antes) { m.relogio = Math.min(m.relogio, h); antes = folha; } if (folha) visto = agora;
  });
  p.quadro(() => { desenhar(ajuda); pintar(visto); lf(antes?.nome ?? 'nada'); lb(`${br(m.bateria, 0)}%`); lc(`${m.entregas}`); lv(`${m.vento}`); });
}
