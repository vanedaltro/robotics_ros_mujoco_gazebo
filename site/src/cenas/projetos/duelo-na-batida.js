import { br } from '../palco.js';
import { grafico, repetir } from '../controle/_comum.js';
import { ESFERA } from './_gravado.js';

export const descricao = 'A mesma esfera cai de 1 metro em dois motores de física: o do capítulo e o MuJoCo, gravado. As curvas coincidem na queda e se separam na batida. O leitor muda o quique e o passo.';
export const dica = 'Mude o passo: o erro da queda muda nos dois juntos, porque é conta. Agora leve o quique a zero: a diferença depois da batida quase some, porque é lei de contato.';
export const opcoes = { plano: true, altura: 1.62, alvo: [0.05, 0, 0.62], proporcao: 1.35 };

const G = 9.81, R = 0.1, FIM = 0.95;
const exata = (t) => 1.1 - (G * t * t) / 2;
/** O Mundo do capítulo com uma esfera só: gravidade, posição, piso. */
export function nosso(h, e) {
  const z = [1.1]; let v = 0;
  for (let k = 0; k < Math.round(FIM / h); k++) { v -= G * h; let n = z.at(-1) + v * h; if (n < R) { n = R; if (v < 0) v *= -e; } z.push(n); }
  return z;
}
export function comparar(ms, e) {
  const h = ms / 1000, a = nosso(h, e), b = ESFERA[ms].map((v) => v / 1e5), livre = Math.floor(0.4 / h + 1e-9), maior = (l) => Math.max(0, ...l);
  return { h, a, b, erro: maior(a.slice(0, livre + 1).map((z, k) => Math.abs(z - exata(k * h)))), queda: maior(a.slice(0, livre + 1).map((z, k) => Math.abs(z - b[k]))), depois: maior(a.map((z, k) => (k > livre ? Math.abs(z - b[k]) : 0))) };
}

export default function (p) {
  const { COR } = p, XS = [-0.88, -0.55];
  p.linha([[-1.08, 0, 0], [-0.35, 0, 0]], COR.claro, 3);
  const bolas = [p.bola(R, COR.turquesa), p.bola(R, COR.laranja)]; p.rotulo('nosso', [XS[0], 0, -0.09], COR.turquesa); p.rotulo('MuJoCo', [XS[1], 0, -0.09], COR.laranja);
  const g = grafico(p, { em: [-0.18, 0, 0], largura: 1.2, altura: 1.2, t: [0, FIM], v: [0, 1.2] }); g.nivel(R, COR.apagado);
  const formula = g.curva(COR.claro, 2, { tracejada: true }), deles = g.curva(COR.laranja, 5), nossa = g.curva(COR.turquesa, 3), marcas = [g.marca(COR.turquesa, 0.018), g.marca(COR.laranja, 0.018)], vao = p.linha([], COR.vermelho, 3);
  formula.dados(Array.from({ length: 46 }, (_, k) => [k / 100, exata(k / 100)])); p.rotulo('altura do centro em 0,95 s', [-0.18, 0, 1.29]).center.set(0, 0.5);
  const muda = { aoMudar: () => p.recomecar() }, quique = p.faixa('Quique do nosso motor', { min: 0, max: 0.9, passo: 0.05, valor: 0.55, ...muda }), passo = p.escolha('Passo dos dois', [['2', '2 ms'], ['5', '5 ms'], ['10', '10 ms']], muda);
  const le = p.leitura('Erro dos dois na queda'), lq = p.leitura('Um contra o outro, na queda'), ld = p.leitura('Depois da batida');
  let c;
  p.inicio(() => { c = comparar(passo.valor, quique.valor); const pares = (l) => l.map((z, k) => [k * c.h, z]); nossa.dados(pares(c.a)); deles.dados(pares(c.b)); le(`${br(1000 * c.erro, 1)} mm`); lq(`${br(1000 * c.queda, 1)} mm`); ld(`${br(100 * c.depois, 1)} cm`); });
  repetir(p, FIM, (t) => {
    const k = Math.min(c.a.length - 1, Math.round(t / c.h)), z = [c.a[k], c.b[k]];
    bolas.forEach((b, i) => { b.position.set(XS[i], 0, z[i]); marcas[i].em(k * c.h, z[i]); }); vao.pontos(Math.abs(z[0] - z[1]) > 0.01 ? z.map((v) => g.ponto(k * c.h, v)) : []);
  }, { ritmo: 0.25, pausa: 2 });
}
