import { br, limitar } from '../palco.js';
import { sorteador, superficie } from '../estimacao/_comum.js';
import { ESCALA, PASSOS, avaliar, avancar, caiu, partida, plateia, recompensa } from './_pendulo.js';
import { Rede, nuvem, trabalhar } from './_rede.js';

export const descricao = 'Uma superfície mostra quanto a rede acha que vale cada estado do pêndulo. Ela sobe enquanto o DQN treina; sem a rede-alvo, dispara para fora da cena. Ao lado, um pêndulo segue a rede.';
export const dica = 'Altura é o valor; a cor é o comando escolhido. As bolinhas são as lembranças estudadas agora. Desligue a rede-alvo e olhe o "Q parado". Depois desligue só a memória e acompanhe a nota.';
export const opcoes = { camera: [1.2, -7, 4.6], alvo: [0.55, 0, 0.75] };

const ACOES = [-1, -0.5, 0, 0.5, 1], GAMA = 0.98, DECISOES = 12000;
const olhar = (e) => [e[0] / ESCALA[0], e[1] / ESCALA[1]];
const maior = (v) => { let m = 0; for (let i = 1; i < v.length; i++) if (v[i] > v[m]) m = i; return m; };

/** O programa do capítulo 8.6: mesma rede, mesmos números, uma decisão por chamada de treinar(). */
export class DQN {
  constructor({ memoria = true, alvo = true, semente = 0 } = {}) {
    this.s = sorteador(semente); this.comMemoria = memoria; this.comAlvo = alvo;
    this.rede = new Rede([2, 64, 64, 5], this.s); this.congelada = new Rede([2, 64, 64, 5], this.s); this.congelada.aproximar(this.rede);
    this.lembrancas = []; this.lote = []; this.k = this.quedas = this.idade = 0; this.estado = partida(this.s);
  }
  decidir = (e) => ACOES[maior(this.rede.frente(olhar(e)))];
  treinar() {
    const { s, k, estado } = this, epsilon = Math.max(0.05, 1 - k / 3000);
    const a = s.uniforme() < epsilon ? s.inteiro(5) : maior(this.rede.frente(olhar(estado)));
    const novo = avancar(estado, ACOES[a]), fim = caiu(novo);
    this.lembrancas.push({ x: olhar(estado), a, r: recompensa(estado, ACOES[a]) - (fim ? 10 : 0), x2: olhar(novo), fim });
    this.quedas += fim;
    if (fim || ++this.idade === PASSOS) { this.estado = partida(s); this.idade = 0; } else this.estado = novo;
    if (k >= 500) this.estudar();
    if (k % 500 === 0) this.congelada.aproximar(this.rede);
    this.k++;
  }
  estudar() {
    const { s, rede, lembrancas } = this, professora = this.comAlvo ? this.congelada : rede;
    this.lote = this.comMemoria ? Array.from({ length: 64 }, () => lembrancas[s.inteiro(lembrancas.length)]) : [lembrancas.at(-1)];
    for (const l of this.lote) {
      const y = l.r + (l.fim ? 0 : GAMA * Math.max(...professora.frente(l.x2)));
      const erro = rede.frente(l.x)[l.a] - y, d = new Float64Array(5);
      d[l.a] = limitar(erro, -1, 1) / this.lote.length; // derivada da smooth_l1
      rede.tras(d);
    }
    rede.aprender();
  }
  parado() { return Math.max(...this.rede.frente([0, 0])); }
  nota(quantos = 10) { return avaliar(this.decidir, sorteador(1), quantos).nota; }
}

export default function (p) {
  const { COR } = p, N = 25, X = 1.9, Y = 1.5, TETO = 2.1, Z = (q) => limitar(q / 25, -0.4, 1.8) * 1.05;
  const A = (i) => -2.5 + (5 * i) / (N - 1), W = (j) => -3 + (6 * j) / (N - 1), lugar = ([a, w], z) => [(limitar(a, -2.5, 2.5) / 2.5) * X, (limitar(w, -3, 3) / 3) * Y, z];
  const mapa = superficie(p, { nx: N, ny: N, x: [-X, X], y: [-Y, Y] });
  const quina = [[-X, -Y], [X, -Y], [X, Y], [-X, Y], [-X, -Y]];
  p.linha(quina.map(([x, y]) => [x, y, TETO]), COR.vermelho, 2, { tracejada: true }); p.rotulo('50: o máximo possível', [0, Y, TETO + 0.15], COR.vermelho);
  p.linha(quina.map(([x, y]) => [x, y, 0]), COR.risco, 1.5);
  p.rotulo('inclinação', [0, -Y - 0.3, 0], COR.apagado); p.rotulo('taxa', [-X - 0.3, 0, 0], COR.apagado); p.rotulo('valor', [-X, Y, 1], COR.apagado);
  const estudadas = nuvem(p, 64, COR.amarelo, 0.04), parado = p.bola(0.07, COR.claro);

  let agente, nota, medida, usar = { memoria: true, alvo: true };
  const pendulo = plateia(p, COR.turquesa, sorteador(3), (e) => agente.decidir(e), 1.5); pendulo.position.set(3.1, 0, 0);
  p.rotulo('sem exploração', [3.1, 0, -0.25], COR.apagado);
  const chave = (campo, nome) => { const b = p.botao(`Desligar ${nome}`, () => { usar[campo] = !usar[campo]; b.textContent = `${usar[campo] ? 'Desligar' : 'Ligar'} ${nome}`; p.recomecar(); }, { destaque: campo === 'alvo' }); };
  chave('alvo', 'a rede-alvo'); chave('memoria', 'a memória');
  const lk = p.leitura('Decisões'), lq = p.leitura('Q parado'), ln = p.leitura('Nota (máximo 200)'), lc = p.leitura('Quedas no treino');

  const pintar = () => {
    mapa.atualizar((i, j) => { const v = agente.rede.frente([A(i), W(j)]), m = maior(v); return [Z(v[m]), (ACOES[m] + 1) / 2]; });
    const altura = (x) => Z(Math.max(...agente.rede.frente(x))) + 0.04;
    estudadas.mostrar(agente.lote.map(({ x }) => lugar(x, altura(x)))); parado.position.set(...lugar([0, 0], altura([0, 0])));
  };
  p.inicio(() => { agente = new DQN(usar); nota = agente.nota(); medida = 0; pintar(); });
  p.quadro((_, dt) => {
    if (dt > 0 && agente.k < DECISOES) {
      trabalhar(9, () => { agente.treinar(); return agente.k < DECISOES; });
      if (agente.k - medida >= 500) { medida = agente.k; nota = agente.nota(); }
      pintar();
    }
    lk(`${agente.k} de ${DECISOES}`); lq(br(agente.parado(), 0)); ln(br(nota, 0)); lc(`${agente.quedas}`);
  });
}
