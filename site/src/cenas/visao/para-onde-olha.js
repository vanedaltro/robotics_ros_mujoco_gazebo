import { br } from '../palco.js';
import { carregar, fotos, maior, passar } from './_vit.js';
import { contorno, quadro } from './_yolo.js';

export const descricao = 'Uma foto com três objetos, dois iguais e um diferente. O leitor escolhe uma ficha, marcada em branco, e a foto acende nos lugares para onde aquela ficha olha. Arcos ligam a ficha aos cinco lugares que mais pesam.';
export const dica = 'Ponha a ficha em cima de um objeto e procure quem acende: muitas vezes são os outros dois, do outro lado da foto. Troque a cabeça, porque cada uma aprendeu a olhar para uma coisa.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0], proporcao: 1.05 };
export const estatica = true;

const L = 2.8, REDES = [['hibrida', 'híbrida'], ['vit', 'ViT, 1º bloco'], ['vit', 'ViT, 2º bloco']];
export default function (p) {
  const { COR } = p, pesos = { hibrida: carregar('hibrida'), vit: carregar('vit') }, fundo = quadro(p, 64, L), ficha = p.linha([], COR.claro, 4), arcos = Array.from({ length: 5 }, () => { const a = p.linha([], COR.amarelo, 3); a.material.transparent = true; return a; }), certa = p.linha([], COR.turquesa, 3);
  let rede = 2, qual = 10; const X = (k) => ((k % 8) * 8 + 4 - 32) * (L / 64), Z = (k) => (32 - (Math.floor(k / 8) * 8 + 4)) * (L / 64);
  const col = p.faixa('Coluna', { min: 0, max: 7, passo: 1, valor: 0, aoMudar: mostrar }), lin = p.faixa('Linha', { min: 0, max: 7, passo: 1, valor: 0, aoMudar: mostrar }), cab = p.faixa('Cabeça (0 = média)', { min: 0, max: 4, passo: 1, valor: 0, aoMudar: mostrar });
  const br1 = p.botao(`Rede: ${REDES[2][1]}`, () => { rede = (rede + 1) % 3; br1.textContent = `Rede: ${REDES[rede][1]}`; mostrar(); }, { destaque: true }); p.botao('Outra foto', () => { qual = (qual + 1) % fotos.length; noObjeto(); mostrar(); });
  const ll = p.leitura('Lugar que mais pesa'), lr = p.leitura('A rede aponta');
  const noObjeto = () => { const [, u, v] = fotos[qual].objetos[1]; col.definir(Math.floor(u / 8)); lin.definir(Math.floor(v / 8)); };
  function mostrar() {
    const { foto, certa: c } = fotos[qual], nome = REDES[rede][0], s = passar(nome, pesos[nome], foto), a = s.atencoes[rede === 2 ? 1 : 0], k = 8 * lin.valor + col.valor, w = new Float32Array(64);
    for (let h = 0; h < 4; h++) if (!cab.valor || cab.valor === h + 1) for (let j = 0; j < 64; j++) w[j] += a[(h * 64 + k) * 64 + j] / (cab.valor ? 1 : 4);
    const teto = Math.max(...w), piso = Math.min(...w); fundo.pintar((l, q) => { const v = foto[64 * l + q], f = ((w[8 * (l >> 3) + (q >> 3)] - piso) / (teto - piso)) ** 1.5; return [v * 0.6 + 0.4 * f, v * 0.6 + 0.26 * f, v * 0.6 * (1 - 0.8 * f)]; });
    ficha.pontos(contorno([(k % 8) * 8 + 4, (k >> 3) * 8 + 4, 8, 8], 0, 0, L, -0.05)); const ordem = [...w.keys()].filter((j) => j !== k).sort((i, j) => w[j] - w[i]);
    arcos.forEach((arco, i) => { const j = ordem[i], x0 = X(k), z0 = Z(k), x1 = X(j), z1 = Z(j), alto = 0.25 * Math.hypot(x1 - x0, z1 - z0); arco.material.opacity = Math.min(1, w[j] / teto); arco.pontos(Array.from({ length: 21 }, (_, q) => { const t = q / 20; return [x0 + t * (x1 - x0), -0.06, z0 + t * (z1 - z0) + 4 * alto * t * (1 - t)]; })); });
    const m = maior(s.notas); certa.material.color.setHex(m === c ? COR.turquesa : COR.vermelho); certa.pontos(contorno([(m % 8) * 8 + 4, (m >> 3) * 8 + 4, 13, 13], 0, 0, L, -0.07));
    ll(`${br(100 * teto, 0)}% (acaso: 2%)`); lr(m === c ? 'o diferente, certo' : 'errou'); p.desenhar();
  }
  noObjeto(); mostrar();
}
