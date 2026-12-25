import { br } from '../palco.js';

export const descricao = 'Três carrinhos recebem o mesmo pedido de velocidade. O do fundo é a referência, o do meio aprende os próprios ganhos e o mais perto tem ganhos fixos. Aos 8 segundos uma caixa cai em cima dos dois últimos.';
export const dica = 'Espere a caixa cair aos 8 s e veja quem fica para trás. Depois teste um aprendiz lento, um apressado e o sensor com ruído: olhe os ganhos.';
export const opcoes = { camera: [0.9, -4.9, 2.9], alvo: [-0.1, 0, 0.1], proporcao: 1.5 };

const H = 0.001, TROCA = 8, FIM = 24, ESCALA = 0.45;
/** Sorteio normal que se repete: a cena é a mesma toda vez. */
const sorteador = (semente) => { let s = semente; const u = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()); };

/** O ensaio do capítulo: `passo()` anda 1 ms. */
export function criarEnsaio({ gama = 4, ruido = 0, constante = false } = {}) {
  const sorteio = sorteador(20261225), s = { t: 0, y: 0, fixo: 0, modelo: 0, ganhos: [0, 1], x: [0, 0, 0] };
  s.passo = () => {
    const r = constante ? 1 : 1 + 0.65 * Math.sin(1.7 * s.t), a = s.t < TROCA ? 1 : 2.6, medida = s.y + (ruido ? ruido * sorteio() : 0), erro = medida - s.modelo, u = s.ganhos[0] * medida + s.ganhos[1] * r;
    s.ganhos = [s.ganhos[0] - H * gama * erro * medida, s.ganhos[1] - H * gama * erro * r];
    s.y += H * (-a * s.y + 2 * u); s.fixo += H * (-a * s.fixo + 2 * (-s.fixo + 1.5 * r)); s.modelo += H * 3 * (r - s.modelo);
    [s.modelo, s.y, s.fixo].forEach((v, i) => { s.x[i] += H * v; }); s.t += H;
  };
  return s;
}

export default function (p) {
  const { COR } = p;
  const piso = p.piso(14, 28); piso.position.z = -0.13;
  const caros = [['referência', 1, COR.azul], ['aprende', 0, COR.turquesa], ['ganho fixo', -1, COR.laranja]].map(([nome, y, cor], i) => {
    const g = new p.THREE.Group(), rodas = []; g.add(p.caixote(0.5, 0.34, 0.12, cor));
    for (const x of [-0.16, 0.16]) for (const s of [-0.19, 0.19]) { const r = p.roda(0.08, 0.05, COR.apagado), raio = p.caixote(0.13, 0.055, 0.02, COR.claro); r.add(raio); r.position.set(x, s, -0.05); g.add(r); rodas.push(r); }
    const caixa = p.caixote(0.32, 0.28, 0.26, COR.claro); g.add(caixa); p.adicionar(g);
    return { y, g, rodas, caixa, i, r: p.rotulo(nome, [0, 0, 0], cor) };
  });
  const gama = p.escolha('Pressa para aprender', [['4', 'γ = 4, a do capítulo'], ['0.4', 'γ = 0,4, lento'], ['40', 'γ = 40, apressado']], { aoMudar: () => p.recomecar() });
  const pedido = p.escolha('Pedido', [['onda', 'Ondulado'], ['reto', 'Constante']], { aoMudar: () => p.recomecar() });
  const ruido = p.escolha('Sensor', [['0', 'Limpo'], ['0.3', 'Com ruído de 0,3']], { aoMudar: () => p.recomecar() });
  const lt = p.leitura('Tempo'), le = p.leitura('Erro: aprende / fixo'), lg = p.leitura('Ganhos (ideais: −1 e 1,5; depois −0,2 e 1,5)');
  let ensaio;
  p.inicio(() => { ensaio = criarEnsaio({ gama: Number(gama.valor), ruido: Number(ruido.valor), constante: pedido.valor === 'reto' }); });
  p.fisica(H, () => { if (ensaio.t > FIM) { p.recomecar(); return; } ensaio.passo(); });
  p.quadro(() => {
    const e = ensaio, cai = Math.min(1, Math.max(0, (e.t - TROCA + 0.35) / 0.35));
    piso.position.x = -((e.x[0] * ESCALA) % 0.5);
    for (const c of caros) {
      c.g.position.set(0.9 + Math.max(-3, (e.x[c.i] - e.x[0]) * ESCALA), c.y, 0); c.rodas.forEach((r) => { r.rotation.y = e.x[c.i] / 0.25; });
      c.caixa.visible = c.i > 0 && cai > 0; c.caixa.position.z = 0.19 + 1.2 * (1 - cai * cai); c.r.position.set(c.g.position.x + 0.72, c.y, 0);
    }
    lt(`${br(e.t, 1)} s`); le(`${br(e.y - e.modelo, 2)} / ${br(e.fixo - e.modelo, 2)}`); lg(e.ganhos.map((g) => br(g, 2)).join(' e '));
  });
}
