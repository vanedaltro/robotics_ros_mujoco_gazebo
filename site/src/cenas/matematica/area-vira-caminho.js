import { br } from '../palco.js';
import { amostrar, pintura, varrer } from './_comum.js';

export const descricao = 'Em cima, um robô anda por uma pista com marcas de 1 metro. Embaixo, a área do gráfico de velocidade vai enchendo de retângulos. A soma dos retângulos move um robô fantasma, que chega perto do verdadeiro quando as fatias são finas.';
export const dica = 'Com 3 fatias o fantasma laranja fica para trás; aumente as fatias e ele alcança. Depois troque a velocidade: área abaixo do eixo é ré, e distância deixa de ser deslocamento.';
export const opcoes = { plano: true, altura: 6.6, alvo: [0, 0, 0.1] };

const CASOS = [
  { v: (t) => 2 * t, x: (t) => t * t, rodou: (t) => t * t, x0: 0, texto: 'Trocar por v = −2 + 2t' },
  { v: (t) => -2 + 2 * t, x: (t) => 1 - 2 * t + t * t, rodou: (t) => (t < 1 ? 2 * t - t * t : 2 - 2 * t + t * t), x0: 1, texto: 'Trocar por v = 2t' },
];
const X = (m) => -4.1 + 0.88 * m; // pista
const T = (t) => -3.4 + 2.4 * t, V = (v) => -1.7 + 0.42 * v; // gráfico

export default function (p) {
  const { COR } = p;
  p.linha([[X(-0.6), 0, 1.75], [X(9.6), 0, 1.75]], COR.apagado, 2);
  for (let m = 0; m <= 9; m++) { p.linha([[X(m), 0, 1.65], [X(m), 0, 1.75]], COR.apagado, 2); p.rotulo(m === 9 ? '9 m' : String(m), [X(m), 0, 1.42]); }
  const robo = (cor, y) => { const g = p.adicionar(new p.THREE.Group()), c = p.caixote(0.62, 0.1, 0.3, cor); c.position.z = 0.32; g.add(c); for (const x of [-0.18, 0.18]) { const r = p.roda(0.13, 0.12, COR.claro); r.position.set(x, -0.06, 0.13); g.add(r); } g.position.set(0, y, 1.76); return g; };
  const fantasma = robo(COR.laranja, 0.5), real = robo(COR.turquesa, 0); fantasma.position.z = 2.35;
  p.linha([[X(-0.6), 0, 2.33], [X(9.6), 0, 2.33]], COR.risco, 1.5);

  p.linha([[T(0), 0, V(0)], [T(3.15), 0, V(0)]], COR.apagado, 1.5); p.linha([[T(0), 0, V(-2.2)], [T(0), 0, V(6.4)]], COR.apagado, 1.5);
  for (let t = 1; t <= 3; t++) p.rotulo(`${t} s`, [T(t), 0, V(0) - 0.2]);
  p.rotulo('v (m/s)', [T(0) + 0.12, 0, V(6)]).center.set(0, 0.5); for (const v of [2, 4, 6]) p.rotulo(String(v), [T(0) - 0.22, 0, V(v)]);
  const curva = p.linha([], COR.turquesa, 4), frente = pintura(p, COR.laranja), re = pintura(p, COR.azul), bordas = p.linha([], COR.laranja, 1.5);

  let caso = CASOS[0];
  const vai = varrer(p, 3, 0.75);
  const n = p.faixa('Fatias', { min: 3, max: 100, passo: 1, valor: 3 });
  const fim = vai.em(p.faixa('Tempo', { min: 0, max: 3, passo: 0.01, valor: 0, unidade: 's', aoMudar: vai.parar }));
  p.botao(CASOS[0].texto, (b) => {
    caso = CASOS[1 - CASOS.indexOf(caso)]; b.textContent = caso.texto; vai.parar(); fim.definir(caso === CASOS[1] ? 2 : 3);
  }, { destaque: true });
  const lerSoma = p.leitura('Soma dos retângulos'), lerX = p.leitura('Deslocamento'), lerD = p.leitura('Distância rodada');

  p.quadro(() => {
    const t = fim.valor, N = n.valor, dt = t / N, mais = [], menos = [], contorno = [[T(0), 0.1, V(0)]];
    let soma = 0;
    for (let k = 0; k < N; k++) {
      const v = caso.v(k * dt), a = T(k * dt), b = T((k + 1) * dt), alto = V(v);
      soma += v * dt;
      // Tiras de altura nula separam a pintura de frente da de ré.
      for (const [lista, vale] of [[mais, v > 0], [menos, v < 0]]) { const h = vale ? alto : V(0); lista.push([a, V(0), h], [b, V(0), h]); }
      contorno.push([a, 0.1, alto], [b, 0.1, alto], [b, 0.1, V(0)]);
    }
    frente.mostrar(mais); re.mostrar(menos); bordas.pontos(t ? contorno : []);
    curva.pontos(amostrar(0, 3, 2, (u) => [T(u), 0, V(caso.v(u))]));
    real.position.x = X(caso.x(t)); fantasma.position.x = X(caso.x0 + soma);
    lerSoma(`${br(soma, 2)} m`); lerX(`${br(caso.x(t) - caso.x0, 2)} m`); lerD(`${br(caso.rodou(t), 2)} m`);
  });
}
