import { bits, etiqueta, hexa, onda } from './_comum.js';

export const descricao = 'As quatro linhas do SPI durante a resposta de um sensor. O sensor troca o bit na descida do relógio. Bolinhas mostram quando o ESP32 lê. No modo certo, ele lê no meio do bit; no errado, logo depois da troca, e o número sai deslocado.';
export const dica = 'Passe pelos quatro modos. Em 0 e 3 a leitura cai no meio do bit e dá 0x47. Em 1 e 2 cai na troca e dá 0x8E, o dobro.';
export const opcoes = { plano: true, altura: 4.7, alvo: [0, 0, 0], proporcao: 1.75 };
export const estatica = true;

const RESPOSTA = 0x47, L = 0.68, INICIO = -2.45, x = (t) => INICIO + L * t;

/** Instantes, em bits, das leituras de cada modo, e o que se lê em cada uma. */
export function leitura(modo) {
  const sobe = modo === 0 || modo === 3, fila = [...bits(RESPOSTA), 0];
  return Array.from({ length: 8 }, (_, k) => (sobe ? { t: k + 0.5, b: fila[k] } : { t: k + 1, b: fila[k + 1] }));
}

export default function (p) {
  const { COR } = p, faixas = [['CS', 1.75], ['SCK', 0.85], ['MOSI', -0.05], ['MISO', -0.95]], H = 0.5;
  for (const [n, z] of faixas) etiqueta(p, n, [-3.7, 0, z + H / 2], n === 'MISO' ? COR.laranja : COR.turquesa);
  const z = Object.fromEntries(faixas), nivel = (n) => (v) => z[n] + v * H;
  p.linha(onda([[-0.8, 1], [-0.4, 0], [8.4, 1]], 8.75, x, nivel('CS')), COR.turquesa, 3);
  p.linha(onda([[-0.4, 0]], 8.4, x, nivel('MOSI')), COR.turquesa, 3); etiqueta(p, 'zeros, só para o relógio andar', [x(1.7), 0, z.MOSI + 0.24], COR.apagado);
  const relogio = p.linha([], COR.turquesa, 3);
  p.linha(onda([[-0.4, 0], ...bits(RESPOSTA).map((b, k) => [k, b]), [8, 0]], 8.4, x, nivel('MISO')), COR.laranja, 4);
  const marcas = Array.from({ length: 8 }, () => ({ l: p.linha([], COR.claro, 1.5, { tracejada: true }), o: p.bola(0.075, COR.claro), s: p.bola(0.06, COR.claro), r: p.rotulo('', [0, 0, 0]) }));
  etiqueta(p, 'lido', [-3.7, 0, -1.6], COR.claro);
  const modo = p.faixa('Modo do SPI', { min: 0, max: 3, passo: 1, valor: 0, aoMudar: mostrar });
  const lp = p.leitura('Relógio parado em'), le = p.leitura('Lê quando ele'), lr = p.leitura('O programa recebe');
  function mostrar() {
    const m = modo.valor, parado = m >= 2 ? 1 : 0, lidos = leitura(m), certo = m === 0 || m === 3, valor = lidos.reduce((v, q) => 2 * v + q.b, 0), trechos = [[-0.4, parado]];
    // O sensor é o mesmo nos quatro modos: o relógio sobe no meio do bit e desce na troca.
    for (let k = 0; k < 8; k++) trechos.push([k, 0], [k + 0.5, 1]);
    trechos.push([8, parado]);
    relogio.pontos(onda(trechos, 8.4, x, nivel('SCK')));
    marcas.forEach((q, i) => {
      const { t, b } = lidos[i], xx = x(t) + (certo ? 0 : 0.05);
      q.l.pontos([[xx, 0, z.MISO + 0.65], [xx, 0, -1.4]]); q.s.position.set(xx, -0.5, z.SCK + H / 2); q.s.material.color.set(certo ? COR.claro : COR.vermelho); q.o.position.set(xx, -0.5, z.MISO + b * H); q.o.material.color.set(certo ? COR.claro : COR.vermelho);
      q.r.position.set(xx, 0, -1.6); q.r.texto(`${b}`); q.r.element.style.color = certo ? '#e8efee' : '#ef5b5b';
    });
    lp(parado ? '3,3 V' : '0 V'); le(certo ? 'sobe' : 'desce'); lr(certo ? `${hexa(valor)}: certo` : `${hexa(valor)}: errado`);
    p.desenhar();
  }
  mostrar();
}
