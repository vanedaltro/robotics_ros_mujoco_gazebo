import { br } from '../palco.js';

export const descricao = 'Um corredor de dez casas com três portas. Uma barra em cada casa mostra a chance de o robô estar ali. Olhar aumenta as barras que combinam com o que ele viu, e andar empurra todas para a direita.';
export const dica = 'Repita a conta do texto: olhe, ande duas casas e olhe de novo. Depois recomece com escorregão e veja as barras se espalharem a cada passo.';
export const opcoes = { plano: true, altura: 5.4, alvo: [4.5, 0, 1.4], proporcao: 1.95 };
export const estatica = true;

const PORTAS = [1, 3, 7], temPorta = (i) => PORTAS.includes(i), normal = (b) => { const s = b.reduce((a, v) => a + v, 0); return b.map((v) => v / s); };
export const olhar = (b, viu) => normal(b.map((v, i) => v * (temPorta(i) === viu ? 0.9 : 0.1)));
export const andar = (b, falha = 0) => normal(b.map((v, i) => (1 - falha) * (b[i - 1] ?? 0) + falha * v));
export default function (p) {
  const { COR } = p, barras = [], nomes = []; let crenca, onde, passos;
  for (let i = 0; i < 10; i++) { p.caixote(0.94, 0.1, 0.5, temPorta(i) ? COR.amarelo : COR.apagado).position.set(i, 0, -0.35); p.rotulo(String(i), [i, -0.2, -0.85], COR.apagado); const b = p.caixote(0.7, 0.1, 1, COR.turquesa); barras.push(b); nomes.push(p.rotulo('', [i, 0, 0.2], COR.claro)); }
  p.rotulo('amarelo: porta', [8.3, 0, 3.75], COR.amarelo); const robo = p.caixote(0.4, 0.1, 0.3, COR.laranja), l = p.leitura('Mais provável'), lf = p.leitura('Aconteceu');
  p.botao('Olhar', () => { crenca = olhar(crenca, temPorta(onde)); mostrar(temPorta(onde) ? 'viu porta' : 'viu parede'); }, { destaque: true });
  p.botao('Andar uma casa', () => { if (onde === 9) return mostrar('fim do corredor'); passos++; crenca = andar(crenca, escorrega.valor / 100); onde++; mostrar('andou'); });
  p.botao('Recomeçar', zerar); const escorrega = p.faixa('Chance de escorregar e ficar', { min: 0, max: 40, passo: 10, valor: 0, unidade: '%', aoMudar: zerar });
  function zerar() { crenca = Array(10).fill(0.1); onde = 1; passos = 0; mostrar('não sabe de nada'); }
  function mostrar(texto) { const m = Math.max(...crenca); crenca.forEach((v, i) => { const h = Math.max(0.02, 3.4 * v); barras[i].scale.z = h; barras[i].position.set(i, 0, h / 2); nomes[i].texto(`${br(100 * v, 0)}%`); nomes[i].position.set(i, -0.2, h + 0.2); }); robo.position.set(onde, -0.2, -0.35); const iguais = crenca.filter((v) => v > 0.99 * m).length; l(iguais > 1 ? `empate de ${iguais}` : `casa ${crenca.indexOf(m)}`); lf(texto); p.desenhar(); }
  zerar();
}
