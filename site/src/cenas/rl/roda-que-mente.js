import { br } from '../palco.js';
import { rms, sorteador } from '../estimacao/_comum.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'Um carrinho anda enquanto a roda patina por um instante. O gráfico mostra a velocidade verdadeira, a que a roda conta e a que o filtro estima juntando a roda com o acelerômetro.';
export const dica = 'Tire a porta e veja a mentira da roda entrar no filtro. Ponha a porta de volta e pare de estimar o desvio: a curva turquesa fica acima da verdade para sempre.';
export const opcoes = { plano: true, altura: 3.7, alvo: [0, 0, 0.05], proporcao: 1.35 };

const H = 0.004, N = 1500, DESVIO = 0.3, ESPERA = 75, PORTA = 0.1, SALTO = 6;

/** Os sinais do primeiro programa do capítulo 8.16, com outro sorteio de ruído. */
export function sinais(semente = 1) {
  const s = sorteador(semente); let v = 0;
  return Array.from({ length: N }, (_, k) => {
    const t = k * H, a = t > 1 && t < 1.5 ? 0.5 : t > 4 && t < 4.5 ? -0.5 : 0, patina = t > 2.5 && t < 2.7; v += a * H;
    return { t, v, patina, roda: v + 0.01 * s.normal() + (patina ? 0.8 : 0), acel: a + DESVIO + 0.1 * s.normal() };
  });
}
export function fundir(dados, { K = 0.05, L = 0.1, porta = PORTA } = {}) {
  let v = dados[0].roda, desvio = 0, recusas = 0;
  return dados.map(({ roda, acel }) => {
    v += (acel - desvio) * H; const surpresa = roda - v; recusas = Math.abs(surpresa) > porta ? recusas + 1 : 0;
    if (Math.abs(surpresa) <= porta || recusas > ESPERA) { v += K * surpresa; desvio -= L * surpresa; }
    return v;
  });
}

export default function (p) {
  const { COR, THREE } = p, dados = sinais(), em = grafico(p, { canto: [-2.1, 0, -0.55], largura: 4.2, altura: 2.1, xs: [0, 6], ys: [-0.15, 1.15], titulo: 0, nomes: ['tempo: 6 s', 'velocidade (m/s)'] });
  const roda = p.linha([], COR.laranja, 1.5), verdade = p.linha([], COR.claro, 5), filtro = p.linha([], COR.turquesa, 2.5);
  [['a roda conta', COR.laranja, 0], ['verdade', COR.claro, 1], ['filtro', COR.turquesa, 2]].forEach(([n, cor, i]) => p.rotulo(n, em(3.9, 1.05 - 0.17 * i), cor).center.set(0, 0.5));
  const carro = p.adicionar(new THREE.Group()), caixa = p.caixote(0.5, 0.3, 0.2, COR.claro); caixa.position.z = 0.26; carro.position.set(0, 0, -1.6);
  const rodas = [-0.15, 0.15].map((x) => { const r = p.roda(0.11, 0.05, COR.laranja), raio = p.caixote(0.2, 0.07, 0.03, COR.fundo); raio.position.y = -0.03; r.position.set(x, -0.2, 0.11); r.add(raio); return r; });
  carro.add(caixa, ...rodas); p.linha([[-2.1, 0, -1.6], [2.1, 0, -1.6]], COR.risco, 3); const aviso = p.rotulo('patinando!', [0, 0, -1.02], COR.vermelho);
  const K = p.faixa('Ouvir a roda: K', { min: 0.01, max: 0.3, passo: 0.01, valor: 0.05, aoMudar: calcular });
  let porta = true, estima = true, curva;
  const bp = p.botao('Tirar a porta', () => { porta = !porta; bp.textContent = porta ? 'Tirar a porta' : 'Pôr a porta'; calcular(); }, { destaque: true });
  const bd = p.botao('Não estimar o desvio', () => { estima = !estima; bd.textContent = estima ? 'Não estimar o desvio' : 'Estimar o desvio'; calcular(); });
  const lt = p.leitura('Erro típico'), lp = p.leitura('Pior erro');
  const de = (f) => dados.map((_, k) => k).filter((k) => k % 6 === 0).map((k) => em(dados[k].t, f(k)));
  function calcular() {
    curva = fundir(dados, { K: K.valor, L: estima ? 0.1 : 0, porta: porta ? PORTA : 9 });
    const erro = curva.map((v, k) => 1000 * (v - dados[k].v)).slice(125); lt(`${br(rms(erro), 0)} mm/s`); lp(`${br(Math.max(...erro.map(Math.abs)), 0)} mm/s`);
  }
  let x, giro, k;
  calcular(); p.inicio(() => { x = giro = k = 0; });
  p.fisica(H, () => { if (k > N + 300) { p.recomecar(); return; } if (k < N) { x += dados[k].v * H; giro += (dados[k].roda * H) / 0.11; } k++; });
  p.quadro(() => {
    const n = Math.min(k, N - 1), corte = p.tempo ? Math.floor(n / SALTO) + 1 : 0, cheio = corte < 3; // parado no começo, mostra o gráfico inteiro
    const [r, v, f] = [de((i) => dados[i].roda), de((i) => dados[i].v), de((i) => curva[i])].map((l) => (cheio ? l : l.slice(0, corte)));
    roda.pontos(r); verdade.pontos(v); filtro.pontos(f);
    carro.position.x = -1.75 + 4 * x; rodas.forEach((q) => { q.rotation.y = 4 * giro; }); aviso.visible = dados[n].patina && k < N; aviso.position.x = carro.position.x;
  });
}
