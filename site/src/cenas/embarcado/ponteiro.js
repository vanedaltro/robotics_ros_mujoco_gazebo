import { hexa } from './_comum.js';

export const descricao = 'Doze caixas de um byte em fila. As oito primeiras guardam quatro números de 16 bits, e as quatro últimas guardam outra variável, chamada alvo. Uma seta, o ponteiro, aponta para duas caixas por vez.';
export const dica = 'Ande com p + n e escreva 99. Depois passe do quarto número e escreva de novo: olhe o que acontece com o alvo, que ninguém mandou mudar.';
export const opcoes = { camera: [0, -6.4, 4], alvo: [0, 0, 0.45], proporcao: 1.6 };
export const estatica = true;

const L = 0.52, X = (b) => (b - 5.5) * L;

export default function (p) {
  const { COR } = p, memoria = new DataView(new ArrayBuffer(12));
  p.piso(12, 24);
  const caixas = Array.from({ length: 12 }, (_, b) => {
    const c = p.caixote(L * 0.92, 0.6, 0.4, COR.risco); c.position.set(X(b), 0, 0.2);
    return { c, r: p.rotulo('', [X(b), -0.3, 0.42], COR.claro) };
  });
  const nomes = Array.from({ length: 4 }, (_, k) => p.rotulo('', [X(2 * k + 0.5), -0.85, 0], COR.turquesa)), nomeAlvo = p.rotulo('', [X(9.5), -0.85, 0], COR.azul);
  p.rotulo('eixos: 4 números de 2 bytes', [X(3.5), -1.35, 0], COR.apagado); p.rotulo('alvo: 4 bytes', [X(9.5), -1.35, 0], COR.apagado);
  const seta = p.seta([0, 0, 2], [0, 0, 1], COR.laranja, 0.045), nota = p.rotulo('', [0, 0, 2.05], COR.laranja);
  const n = p.faixa('p +', { min: 0, max: 5, passo: 1, valor: 0, aoMudar: mostrar });
  p.botao('Escrever 99', () => { memoria.setInt16(2 * n.valor, 99, true); mostrar(); }, { destaque: true });
  p.botao('Desfazer tudo', () => { encher(); mostrar(); });
  const le = p.leitura('Endereço'), lv = p.leitura('O que está lá'), la = p.leitura('alvo');

  function encher() { [10, -200, 981, 7].forEach((v, k) => memoria.setInt16(2 * k, v, true)); memoria.setInt32(8, 60, true); }
  const escrito = (v) => v.toLocaleString('pt-BR').replace('-', '−');
  function mostrar() {
    const k = n.valor, fora = k > 3, alvo = memoria.getInt32(8, true), x = X(2 * k + 0.5);
    caixas.forEach(({ c, r }, b) => {
      const aqui = b >> 1 === k; c.material.color.setHex(aqui ? (fora ? COR.vermelho : COR.laranja) : b < 8 ? COR.turquesa : COR.azul);
      c.scale.z = aqui ? 1.25 : 1; c.position.z = 0.2 * c.scale.z; r.position.z = 0.4 * c.scale.z + 0.02; r.texto(hexa(memoria.getUint8(b)).slice(2));
    });
    nomes.forEach((r, i) => r.texto(escrito(memoria.getInt16(2 * i, true)))); nomeAlvo.texto(escrito(alvo));
    seta.mover([x, 0, 1.85], [x, 0, 0.62]); nota.position.x = x; nota.texto(fora ? `p + ${k}: fora da lista` : `p + ${k}`);
    le(`${1000 + 2 * k}`); lv(escrito(memoria.getInt16(2 * k, true))); la(escrito(alvo));
    p.desenhar();
  }
  encher(); mostrar();
}
