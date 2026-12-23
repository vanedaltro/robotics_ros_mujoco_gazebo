import { br, limitar } from '../palco.js';
import { sorteador, superficie } from '../estimacao/_comum.js';

export const descricao = 'Uma superfície laranja em forma de rampa cortada é o professor. Uma superfície turquesa, a rede neural, começa torta e se ajusta a ela enquanto treina.';
export const dica = 'A trama laranja é o professor (o LQR cortado em ±1); a superfície é a rede. Troque para "só quedas": o erro cai a zero dentro do retângulo e a rede inventa todo o resto.';
export const opcoes = { camera: [3.6, -7.2, 4], alvo: [0, 0, -0.35] };

const professor = (a, b) => limitar(2.85 * a + 1.38 * b, -1, 1), VOLTAS = 4000;
const AULAS = { completas: [[-1.5, 1.5], [-3, 3]], quedas: [[0.6, 1.5], [0, 3]] };

/** Rede 2 → n → 1 do capítulo 8.5, com a retropropagação escrita à mão. */
export class Rede {
  constructor(n, semente = 0) {
    this.s = sorteador(semente); this.volta = 0; this.perda = NaN;
    const sorte = (desvio) => Float64Array.from({ length: n }, () => this.s.normal(0, desvio));
    Object.assign(this, { n, wa: sorte(0.7), wb: sorte(0.7), b1: new Float64Array(n), w2: sorte(0.25), b2: 0, meio: new Float64Array(n) });
  }
  frente(a, b) {
    let y = this.b2;
    for (let i = 0; i < this.n; i++) y += this.w2[i] * (this.meio[i] = Math.tanh(a * this.wa[i] + b * this.wb[i] + this.b1[i]));
    return y;
  }
  /** Um minilote de 64 exemplos e um passo contra o gradiente. */
  treinar([[a0, a1], [b0, b1]], passo = 0.1, lote = 64) {
    const { n } = this, g = new Float64Array(4 * n + 1); let perda = 0;
    for (let k = 0; k < lote; k++) {
      const a = this.s.uniforme(a0, a1), b = this.s.uniforme(b0, b1), e = this.frente(a, b) - professor(a, b), saida = (2 * e) / lote;
      perda += (e * e) / lote; g[4 * n] += saida;
      for (let i = 0; i < n; i++) {
        const culpa = saida * this.w2[i] * (1 - this.meio[i] ** 2);
        g[i] += culpa * a; g[n + i] += culpa * b; g[2 * n + i] += culpa; g[3 * n + i] += saida * this.meio[i];
      }
    }
    for (let i = 0; i < n; i++) { this.wa[i] -= passo * g[i]; this.wb[i] -= passo * g[n + i]; this.b1[i] -= passo * g[2 * n + i]; this.w2[i] -= passo * g[3 * n + i]; }
    this.b2 -= passo * g[4 * n]; this.perda = perda; this.volta++;
  }
  erro(m = 41) { let s = 0; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const a = -1.5 + (3 * i) / (m - 1), b = -3 + (6 * j) / (m - 1); s += (this.frente(a, b) - professor(a, b)) ** 2; } return Math.sqrt(s / m ** 2); }
}

export default function (p) {
  const { COR } = p, N = 37, X = 1.35, Y = 0.72, Z = 1.1; // escala do desenho em cada eixo
  const x = [-1.5 * X, 1.5 * X], y = [-3 * Y, 3 * Y], A = (i) => -1.5 + (3 * i) / (N - 1), B = (j) => -3 + (6 * j) / (N - 1);
  const rede3d = superficie(p, { nx: N, ny: N, x, y });
  for (let k = 0; k <= 8; k++) {
    const u = k / 8, fio = (f) => p.linha(Array.from({ length: N }, (_, i) => f(i)), COR.laranja, 1.5);
    const a = -1.5 + 3 * u, b = -3 + 6 * u;
    fio((i) => [a * X, B(i) * Y, professor(a, B(i)) * Z]); fio((i) => [A(i) * X, b * Y, professor(A(i), b) * Z]);
  }
  const chao = -1.75, caixa = ([[a0, a1], [b0, b1]]) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1], [a0, b0]].map(([a, b]) => [a * X, b * Y, chao]);
  p.linha(caixa(AULAS.completas), COR.risco, 2);
  const area = p.linha([], COR.amarelo, 4);
  p.rotulo('inclinação', [0, -3 * Y - 0.35, chao], COR.apagado); p.rotulo('taxa', [1.5 * X + 0.35, 0, chao], COR.apagado); p.rotulo('onde houve aula', [0, 3 * Y, chao + 0.15], COR.amarelo);
  const meio = p.bola(0.07, COR.claro); p.rotulo('comando', [-1.5 * X, 3 * Y, 1.45], COR.apagado);

  let rede, aulas = 'completas';
  const neuronios = p.faixa('Neurônios no meio', { min: 1, max: 64, passo: 1, valor: 16, aoMudar: () => p.recomecar() });
  const troca = p.botao('Dar aula só de quedas', () => { aulas = aulas === 'completas' ? 'quedas' : 'completas'; troca.textContent = aulas === 'completas' ? 'Dar aula só de quedas' : 'Dar aulas completas'; p.recomecar(); }, { destaque: true });
  const lv = p.leitura('Volta'), lp = p.leitura('Perda nas aulas'), le = p.leitura('Erro no mapa todo'), l0 = p.leitura('Comando com o robô reto');

  p.inicio(() => { rede = new Rede(neuronios.valor); area.pontos(caixa(AULAS[aulas])); });
  p.quadro((t, dt) => {
    // Começa devagar, para dar tempo de ver a superfície dobrar.
    const voltas = dt > 0 ? (t < 2 ? 2 : 12) : 0;
    for (let k = 0; k < voltas && rede.volta < VOLTAS; k++) rede.treinar(AULAS[aulas]);
    rede3d.atualizar((i, j) => { const v = rede.frente(A(i), B(j)); return [limitar(v, -1.5, 1.5) * Z, 0.5 * limitar((v + 1) / 2, 0, 1)]; });
    const reto = rede.frente(0, 0); meio.position.set(0, 0, reto * Z);
    lv(`${rede.volta}`); lp(Number.isNaN(rede.perda) ? '—' : br(rede.perda, 4)); le(br(rede.erro(), 3)); l0(br(reto, 2));
  });
}
