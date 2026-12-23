import { br, limitar } from '../palco.js';

export const descricao = 'Dois carrinhos tentam parar na bandeira em um piso torto. O laranja, sem memória, estaciona fora do ponto. O turquesa soma o erro e volta até a bandeira.';
export const dica = 'A coluna ao lado do turquesa é a memória. Segure os dois por uns segundos e solte: a coluna encheu, e ele passa do ponto pagando a dívida. O limite da soma existe para essa conta não crescer sem fim.';
export const opcoes = { camera: [0.3, -6, 3.1], alvo: [0.2, 0, 0.2] };

const H = 0.02, C = 3, GANHO = 3, LIMITE = 0.5;

/** O carrinho do capítulo 8.15. Devolve o estado depois de um passo. */
export function passo({ x, v, soma }, { k, d, memoria }) {
  soma = limitar(soma + x * H, -LIMITE, LIMITE);
  v += (-k * x - C * v - (memoria ? GANHO * soma : 0) + d) * H;
  return { x: x + v * H, v, soma };
}

export default function (p) {
  const { COR, THREE } = p, E = 8; // posição ampliada 8 vezes, como no vídeo
  const pistas = [[0.55, false, COR.laranja, 'sem memória'], [-0.55, true, COR.turquesa, 'com memória']].map(([y, memoria, cor, nome]) => {
    const pista = p.adicionar(new THREE.Group()); pista.position.y = y;
    const chao = p.caixote(4.6, 0.7, 0.05, COR.chao); chao.position.z = -0.03;
    const marca = p.caixote(0.03, 0.7, 0.01, COR.amarelo); marca.position.z = 0.005;
    const mastro = p.caixote(0.025, 0.025, 0.6, COR.claro); mastro.position.set(0, 0.32, 0.3);
    const pano = p.caixote(0.24, 0.01, 0.15, COR.amarelo); pano.position.set(0.13, 0.32, 0.52);
    const carro = new THREE.Group(), caixa = p.caixote(0.46, 0.34, 0.16, cor); caixa.position.z = 0.2;
    const rodas = [[-0.14, 0.2], [0.14, 0.2], [-0.14, -0.2], [0.14, -0.2]].map(([a, b]) => { const r = p.roda(0.08, 0.05, COR.claro); r.position.set(a, b, 0.08); return r; });
    carro.add(caixa, ...rodas); pista.add(chao, marca, mastro, pano, carro);
    p.rotulo(nome, [-2.3, y, 0.45], cor);
    return { memoria, pista, carro, rodas, e: null };
  });
  const coluna = p.caixote(0.12, 0.12, 1, COR.turquesa); p.rotulo('memória', [2.75, -0.55, -0.25], COR.apagado);
  p.linha([[2.65, -0.55, 0.9], [2.85, -0.55, 0.9]], COR.apagado, 2); p.rotulo('limite', [3.05, -0.55, 0.9], COR.apagado);

  const d = p.faixa('Piso empurra', { min: -0.5, max: 0.5, passo: 0.1, valor: 0.4, unidade: 'm/s²' }), k = p.faixa('Mola k', { min: 2, max: 10, passo: 1, valor: 4, unidade: 's⁻²' });
  let preso = false;
  const segurar = p.botao('Segurar os dois fora do ponto', () => { preso = !preso; segurar.textContent = preso ? 'Soltar' : 'Segurar os dois fora do ponto'; }, { destaque: true });
  const lc = p.leitura('Conta d/k'), ls = p.leitura('Sem memória'), lm = p.leitura('Com memória');

  p.inicio(() => { for (const q of pistas) q.e = { x: 0, v: 0, soma: 0 }; });
  p.fisica(H, () => {
    for (const q of pistas) q.e = preso ? { x: 0.15, v: 0, soma: limitar(q.e.soma + 0.15 * H, -LIMITE, LIMITE) } : passo(q.e, { k: k.valor, d: d.valor, memoria: q.memoria });
  });
  p.quadro(() => {
    for (const q of pistas) {
      q.pista.rotation.y = 0.2 * d.valor; // inclinação exagerada: 0,4 m/s² são só 2,3°
      q.carro.position.x = limitar(q.e.x * E, -2.05, 2.05);
      q.rodas.forEach((r) => { r.rotation.y = q.carro.position.x / 0.08; });
    }
    const soma = Math.abs(pistas[1].e.soma) / LIMITE;
    coluna.scale.z = Math.max(0.01, 0.9 * soma); coluna.position.set(2.75, -0.55, 0.45 * soma);
    lc(`${br((100 * d.valor) / k.valor, 1)} cm`); ls(`${br(100 * pistas[0].e.x, 1)} cm`); lm(`${br(100 * pistas[1].e.x, 1)} cm`);
  });
}
