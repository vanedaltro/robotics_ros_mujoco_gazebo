import { br } from '../palco.js';

export const descricao = 'Cada casa de um corredor é uma barra, e a altura é o valor da casa. A cada rodada o valor da tomada se espalha para os vizinhos, e uma seta mostra a melhor ação.';
export const dica = 'Barra para cima é valor positivo; para baixo, negativo. Baixe o γ e veja a fama da tomada parar no meio do caminho. Na grade, a regra é a mesma, com quatro ações.';
export const opcoes = { camera: [1.2, -7.4, 4.8], alvo: [0, 0, 0.35] };

// T: tomada, E: escada, #: parede.
const MAPAS = { corredor: ['T....E'], grade: ['T..#...', '.#...#.', '...E...', '.#.....', '...#...'] };
const LADOS = [[-1, 0], [1, 0], [0, -1], [0, 1]], ALTURA = 0.2; // unidades de desenho por ponto de valor

export class Mundo {
  constructor(nome) {
    this.mapa = MAPAS[nome]; this.nx = this.mapa[0].length; this.ny = this.mapa.length;
    this.acoes = this.ny === 1 ? LADOS.slice(0, 2) : LADOS;
    this.V = new Array(this.nx * this.ny).fill(0); this.rodada = 0; this.mudanca = Infinity;
  }
  casa(i, j) { return i < 0 || j < 0 || i >= this.nx || j >= this.ny ? '#' : this.mapa[j][i]; }
  /** Nota e valor futuro de um movimento; bater na parede gasta bateria e não sai do lugar. */
  mover(i, j, [di, dj], gama) {
    const c = this.casa(i + di, j + dj);
    if (c === 'T') return 10;
    if (c === 'E') return -10;
    return -1 + gama * (c === '#' ? this.V[j * this.nx + i] : this.V[(j + dj) * this.nx + i + di]);
  }
  /** Com 0,8 vai para onde mandou; com 0,2 escorrega para o lado oposto. */
  melhor(i, j, gama) {
    const q = this.acoes.map((a) => 0.8 * this.mover(i, j, a, gama) + 0.2 * this.mover(i, j, [-a[0], -a[1]], gama));
    const valor = Math.max(...q);
    return { valor, acao: this.acoes[q.indexOf(valor)] };
  }
  rodar(gama) {
    const novo = this.V.map((v, k) => (this.mapa[Math.floor(k / this.nx)][k % this.nx] === '.' ? this.melhor(k % this.nx, Math.floor(k / this.nx), gama).valor : 0));
    this.mudanca = Math.max(...novo.map((v, k) => Math.abs(v - this.V[k])));
    this.V = novo; this.rodada++;
  }
}

export default function (p) {
  const { COR, THREE } = p;
  let nome = 'corredor', mundo, casas = [], espera, conjunto;

  const gama = p.faixa('Desconto γ', { min: 0.3, max: 0.99, passo: 0.01, valor: 0.9, aoMudar: () => p.recomecar() });
  const troca = p.botao('Trocar para a grade', () => {
    nome = nome === 'corredor' ? 'grade' : 'corredor';
    troca.textContent = nome === 'corredor' ? 'Trocar para a grade' : 'Trocar para o corredor';
    p.recomecar();
  });
  p.botao('Mais uma rodada', () => { mundo.rodar(gama.valor); espera = 1.5; }, { destaque: true });
  const lr = p.leitura('Rodada'), lm = p.leitura('Maior mudança');

  function montar() {
    // Rótulos são elementos da página: só saem dela se forem removidos do grupo um a um.
    conjunto?.traverse((o) => { o.element?.remove(); o.geometry?.dispose(); o.material?.dispose(); });
    conjunto?.removeFromParent();
    conjunto = p.adicionar(new THREE.Group()); casas = [];
    const antes = p.cena.children.length, { nx, ny } = mundo;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = i - (nx - 1) / 2, y = (ny - 1) / 2 - j, c = mundo.casa(i, j);
      p.linha([[x - 0.46, y - 0.46, 0], [x + 0.46, y - 0.46, 0], [x + 0.46, y + 0.46, 0], [x - 0.46, y + 0.46, 0], [x - 0.46, y - 0.46, 0]], COR.risco, 2);
      if (c === '#') { p.caixote(0.9, 0.9, 0.3, COR.risco).position.set(x, y, 0.15); continue; }
      const barra = p.caixote(0.72, 0.72, 1, COR.turquesa); barra.position.set(x, y, 0);
      if (c !== '.') {
        const h = c === 'T' ? 2 : -2;
        barra.scale.z = 2; barra.position.z = h / 2; barra.material.color.setHex(c === 'T' ? COR.laranja : COR.vermelho);
        p.rotulo(c === 'T' ? 'tomada +10' : 'escada −10', [x, y, c === 'T' ? h + 0.6 : ny > 1 ? 0.25 : 0.85], c === 'T' ? COR.laranja : COR.vermelho);
        continue;
      }
      casas.push({ i, j, x, y, barra, h: 0, seta: p.seta([0, 0, 0], [0.1, 0, 0], COR.claro, 0.03), rotulo: p.rotulo('', [0, 0, 0]) });
    }
    conjunto.add(...p.cena.children.slice(antes));
    if (ny > 1) { conjunto.scale.setScalar(0.72); conjunto.position.z = 0.3; } // a grade é maior que o corredor
  }
  p.inicio(() => { mundo = new Mundo(nome); espera = 1.2; montar(); });
  const frio = new THREE.Color(COR.azul), quente = new THREE.Color(COR.turquesa);
  p.quadro((_, dt) => {
    espera -= dt;
    if (espera < 0 && mundo.mudanca > 1e-4) { mundo.rodar(gama.valor); espera = mundo.rodada < 6 ? 1 : 0.25; }
    const f = p.tocando ? 1 - Math.exp(-8 * dt) : 1;
    for (const c of casas) {
      const v = mundo.V[c.j * mundo.nx + c.i];
      c.h += f * (v * ALTURA - c.h);
      c.barra.scale.z = Math.max(0.01, Math.abs(c.h)); c.barra.position.z = c.h / 2;
      c.barra.material.color.lerpColors(frio, quente, Math.min(1, Math.max(0, v / 6 + 0.4)));
      const topo = Math.max(0, c.h) + 0.06, [dx, dy] = mundo.melhor(c.i, c.j, gama.valor).acao;
      c.seta.visible = mundo.rodada > 0;
      if (c.seta.visible) c.seta.mover([c.x - 0.28 * dx, c.y + 0.28 * dy, topo], [c.x + 0.28 * dx, c.y - 0.28 * dy, topo]);
      c.rotulo.texto(br(v, nome === 'corredor' ? 2 : 1)); c.rotulo.visible = nome === 'corredor' || innerWidth > 600; // na grade do celular os números se atropelam
      c.rotulo.position.set(c.x, c.y, topo + 0.28);
    }
    lr(`${mundo.rodada}`); lm(Number.isFinite(mundo.mudanca) ? br(mundo.mudanca, 5) : '—');
  });
}
