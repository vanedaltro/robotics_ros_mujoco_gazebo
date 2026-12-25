import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { grafico } from '../controle/_comum.js';

export const descricao = 'Um robozinho anda num corredor escorregadio entre uma tomada e uma escada. A cena soma as notas com desconto a cada passo e mostra a média das tentativas chegando perto do valor exato.';
export const dica = 'Acompanhe a conta de uma tentativa passo a passo. Depois rode mil de uma vez: a linha treme no começo e sossega em cima do valor exato.';
export const opcoes = { camera: [0, -8.4, 3.9], alvo: [0, 0, 1.55] };

const POLITICAS = { esquerda: () => -1, direita: () => 1, moeda: null };
/** Uma tentativa do capítulo: devolve as casas visitadas, as notas e o retorno. */
export function tentativa(casa, politica, gama, erro, s) {
  const casas = [casa], notas = []; let peso = 1, G = 0;
  while (casa > 0 && casa < 5 && notas.length < 2000) {
    const pedido = politica ? politica() : s.uniforme() < 0.5 ? -1 : 1; casa += s.uniforme() < erro ? -pedido : pedido;
    const r = casa === 0 ? 10 : casa === 5 ? -10 : -1; casas.push(casa); notas.push(r); G += peso * r; peso *= gama;
  }
  return { casas, notas, G };
}
/** Valor de cada casa, sem sortear: repete Bellman até parar de mudar. */
export function exato(nome, gama, erro) {
  const esq = nome === 'esquerda' ? 1 - erro : nome === 'direita' ? erro : 0.5; let V = [0, 0, 0, 0, 0, 0];
  const ida = (v, c) => (c === 0 ? 10 : c === 5 ? -10 : -1 + gama * v[c]);
  for (let k = 0; k < 20000; k++) { const novo = V.map((_, c) => (c === 0 || c === 5 ? 0 : esq * ida(V, c - 1) + (1 - esq) * ida(V, c + 1))); if (Math.max(...novo.map((v, i) => Math.abs(v - V[i]))) < 1e-10) return novo; V = novo; }
  return V;
}

export default function (p) {
  const { COR, THREE } = p, X = (c) => (c - 2.5) * 1.25;
  for (let c = 0; c < 6; c++) { const chao = p.caixote(1.18, 1.18, 0.1, c === 0 ? COR.turquesa : c === 5 ? COR.vermelho : COR.risco); chao.position.set(X(c), 0, c === 5 ? -0.35 : -0.05); p.rotulo(c === 0 ? 'tomada +10' : c === 5 ? 'escada −10' : `${c}`, [X(c), -0.85, c === 5 ? -0.3 : 0]); }
  const robo = p.adicionar(new THREE.Group()), corpo = p.caixote(0.5, 0.42, 0.42, COR.laranja), olho = p.bola(0.07, COR.claro), rodas = [-0.25, 0.25].map((y) => { const r = p.roda(0.13, 0.08, COR.apagado); r.position.set(0, y, 0.13); return r; }); corpo.position.z = 0.38; olho.position.set(-0.25, -0.12, 0.45); robo.add(corpo, olho, ...rodas);
  const fala = p.rotulo('', [0, 0, 0]), g = grafico(p, { em: [-3.1, 0.9, 1.35], largura: 6.2, altura: 1.9, t: [0, 4], v: [-12, 10] }), nivel = g.nivel(0, COR.turquesa), curva = g.curva(COR.laranja, 3), ponto = g.marca(COR.claro, 0.014);
  p.rotulo('média das tentativas; tracejado: valor exato', [-3.1, 0.9, 3.5]).center.set(0, 0.5); [1, 10, 100, 1000, 10000].forEach((n, i) => p.rotulo(n.toLocaleString('pt-BR'), [-3.1 + 1.55 * i, 0.9, 1.17]));
  let s, atual, passo, relogio, soma, n, historia, valor;
  const muda = { aoMudar: () => p.recomecar() }, largada = p.escolha('Largada', ['1', '2', '3', '4'].map((c) => [c, `casa ${c}`]), { valor: '3', ...muda }), regra = p.escolha('Política', [['esquerda', 'Sempre para a tomada'], ['direita', 'Sempre para a escada'], ['moeda', 'Cara ou coroa']], muda), gama = p.faixa('Desconto γ', { min: 0.3, max: 0.99, passo: 0.01, valor: 0.9, ...muda }), erro = p.faixa('Chance de escorregar', { min: 0, max: 50, passo: 5, valor: 20, unidade: '%', ...muda });
  const nova = () => tentativa(+largada.valor, POLITICAS[regra.valor], gama.valor, erro.valor / 100, s);
  const anotar = (G) => { soma += G; n++; if (n < 100 || n % 25 === 0) historia.push([Math.log10(n), soma / n]); };
  p.botao('Mais mil tentativas', () => { for (let k = 0; k < 1000 && n < 10000; k++) anotar(nova().G); mostrar(); p.desenhar(); }, { destaque: true });
  const lg = p.leitura('Conta desta tentativa'), lm = p.leitura('Média'), lv = p.leitura('Valor exato');
  const mostrar = () => { curva.dados(historia); if (n) ponto.em(Math.log10(n), soma / n); ponto.visible = n > 0; lm(n ? `${br(soma / n, 2)} em ${n.toLocaleString('pt-BR')}` : '—'); };
  p.inicio(() => { s = sorteador(5); soma = n = 0; historia = []; valor = exato(regra.valor, gama.valor, erro.valor / 100)[+largada.valor]; nivel.em(valor); lv(br(valor, 2)); atual = nova(); passo = 0; relogio = 0; mostrar(); });
  p.quadro((_, dt) => {
    relogio += Math.max(0, dt) * 1.6; const fim = atual.notas.length;
    while (relogio >= 1) { relogio -= 1; passo++; if (passo === fim) { if (n < 10000) anotar(atual.G); mostrar(); } if (passo > fim + 1) { atual = nova(); passo = 0; } }
    const k = Math.min(passo, fim), prox = Math.min(k + 1, fim), f = Math.min(1, relogio * 1.6), de = atual.casas[k], para = atual.casas[prox], x = X(de + (para - de) * f);
    robo.position.set(x, 0, para === 5 ? -0.3 * f : 0); rodas.forEach((r) => { r.rotation.y = x / 0.13; });
    const feitas = atual.notas.slice(0, k), parcial = feitas.reduce((a, r, i) => a + r * gama.valor ** i, 0);
    fala.position.set(x, 0, 0.95); fala.texto(k ? `${feitas[k - 1] > 0 ? '+' : ''}${br(feitas[k - 1], 0)} × ${br(gama.valor ** (k - 1), 2)}` : 'largada'); lg(k ? `${br(parcial, 2)}${k === fim ? ' (fim)' : ''}` : '0');
  });
}
