import { br } from '../palco.js';
import { abrir, carregar, contorno, escolher, fotos, passar, quadro, semRepetir } from './_yolo.js';

export const descricao = 'Uma foto dividida em 8 por 8 células. As células pintadas são as cobradas pelo objeto durante o treino, em três regras diferentes. Por cima, as caixas que cada rede propõe.';
export const dica = 'Com quatro células por objeto aparecem caixas repetidas: ligue a NMS e elas somem. Com uma célula por objeto não há o que limpar, mas às vezes um objeto fica sem dono.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0], proporcao: 1.05 };
export const estatica = true;

const REGRAS = [['v1', 'YOLOv1, a célula do centro'], ['quatro', 'moderna, as 4 melhores'], ['uma', 'moderna, só a melhor']], L = 2.8;
export default function (p) {
  const { COR } = p, redes = Object.fromEntries(REGRAS.map(([n]) => [n, carregar(n)])), cores = [COR.turquesa, COR.laranja], fundo = quadro(p, 64, L), pinta = quadro(p, 8, L, { transparent: true, opacity: 0.45, blending: p.THREE.AdditiveBlending }); pinta.position.y = -0.01;
  for (let k = 0; k <= 8; k++) { const q = -L / 2 + (k * L) / 8; p.linha([[q, -0.02, -L / 2], [q, -0.02, L / 2]], COR.risco, 1); p.linha([[-L / 2, -0.02, q], [L / 2, -0.02, q]], COR.risco, 1); }
  const linhas = Array.from({ length: 24 }, () => p.linha([], COR.turquesa, 3));
  let regra = 1, qual = 3, nms = false;
  const br1 = p.botao(`Regra: ${REGRAS[1][1]}`, () => { regra = (regra + 1) % 3; br1.textContent = `Regra: ${REGRAS[regra][1]}`; mostrar(); }, { destaque: true });
  const bn = p.botao('Ligar a NMS', () => { nms = !nms; bn.textContent = nms ? 'Desligar a NMS' : 'Ligar a NMS'; mostrar(); });
  p.botao('Outra foto', () => { qual = (qual + 1) % fotos.length; mostrar(); });
  const lc = p.leitura('Células cobradas'), lb = p.leitura('Caixas'), lo = p.leitura('Objetos na foto');
  function mostrar() {
    const [nome] = REGRAS[regra], { foto, objetos } = fotos[qual], r = abrir(passar(redes[nome], foto).at(-1).x, nome), cobradas = new Set();
    for (const o of objetos) if (nome === 'v1') cobradas.add(8 * Math.floor(o[2] / 8) + Math.floor(o[1] / 8)); else escolher(r, o, nome === 'quatro' ? 4 : 1).forEach(({ i, j }) => cobradas.add(8 * i + j));
    fundo.pintar((l, c) => { const v = 0.75 * foto[64 * l + c]; return [v, v, v]; }); pinta.pintar((l, c) => (cobradas.has(8 * l + c) ? [1, 0.75, 0.2] : [0, 0, 0]));
    let caixas = r.filter((c) => c.nota > 0.4); if (nms) caixas = semRepetir(caixas);
    linhas.forEach((l, k) => { const c = caixas[k]; if (!c) { l.pontos([]); return; } l.material.color.setHex(cores[c.classe]); l.pontos(contorno(c.caixa, 0, 0, L, -0.05)); });
    lc(br(cobradas.size, 0)); lb(br(caixas.length, 0)); lo(br(objetos.length, 0)); p.desenhar();
  }
  mostrar();
}
