import { br } from '../palco.js';
import { carregar, fotos, maior, passar } from './_vit.js';
import { contorno, quadro } from './_yolo.js';

export const descricao = 'A mesma foto três vezes, uma para cada rede: CNN, ViT e híbrida. Cada rede marca o objeto que ela acha diferente dos outros dois. Verde é acerto, vermelho é erro, e o placar soma.';
export const dica = 'Tente responder antes de olhar. A CNN sabe o que é copo e o que é caixa, mas cada célula dela não enxerga o outro lado da mesa.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0], proporcao: 2 };

const NOMES = [['cnn', 'CNN'], ['vit', 'ViT'], ['hibrida', 'híbrida']], L = 1.9;
export default function (p) {
  const { COR } = p, redes = NOMES.map(([n]) => carregar(n)), respostas = fotos.map(({ foto }) => NOMES.map(([n], k) => maior(passar(n, redes[k], foto).notas)));
  const telas = NOMES.map(([, nome], k) => { const x = (k - 1) * 2.05, q = quadro(p, 64, L); q.position.x = x; p.rotulo(nome, [x, 0, 1.18], COR.claro); return { q, x, l: p.linha([], COR.turquesa, 5), r: p.rotulo('', [x, 0, -1.18]) }; });
  const le = NOMES.map(([, n]) => p.leitura(n)); let atual;
  p.botao('Próxima foto', () => { p.tempo = (Math.floor(p.tempo / 2.6) + 1) * 2.6; atual = undefined; mostrar(); }, { destaque: true });
  function mostrar() {
    const total = Math.floor(p.tempo / 2.6), i = total % fotos.length; if (total === atual) return; atual = total; const { foto, certa } = fotos[i], vistas = Math.min(total + 1, fotos.length);
    telas.forEach(({ q, x, l, r }, k) => {
      const m = respostas[i][k], bom = m === certa; q.pintar((a, b) => { const v = foto[64 * a + b]; return [v, v, v]; }); l.material.color.setHex(bom ? COR.turquesa : COR.vermelho); l.pontos(contorno([(m % 8) * 8 + 4, (m >> 3) * 8 + 4, 18, 18], x, 0, L, -0.05)); r.texto(bom ? 'acertou' : 'errou'); r.element.style.color = bom ? '#2ec4b6' : '#ef5b5b';
      le[k](`${br(respostas.slice(0, vistas).filter((s, n) => s[k] === fotos[n].certa).length, 0)} de ${vistas}`);
    });
  }
  p.inicio(() => { atual = undefined; mostrar(); }); p.quadro(mostrar);
}
