import { br, limitar, rk4 } from '../palco.js';
import { grafico, repetir } from '../controle/_comum.js';

export const descricao = 'Um robô inclinado se equilibra e estica a perna 8 centímetros. O gráfico compara a tração que ele usa com a que o piso consegue dar. Onde a primeira passa da segunda, a roda patinaria.';
export const dica = 'Baixe o atrito até a margem acabar, logo na largada. Depois peça a subida em 0,1 s: com mola macia quase nada muda, com mola dura metade do peso some do chão.';
export const opcoes = { plano: true, altura: 1.25, alvo: [0.36, 0, 0.42], proporcao: 1.4 };

const G = 9.81, CORPO = 2, RODAS = 3, H = 0.005, DUR = 5, SUBIDAS = { calma: [1, 160, 30], pressa: [0.1, 160, 30], dura: [0.1, 3000, 150] }, K = [-3.46, -124.72, -7.84, -23.33];
/** Nível 1 do capítulo, com a altura subindo a partir de t = 2 s. O segundo argumento é [duração da subida, rigidez, amortecimento]. */
export function levantar(graus, [subida, mola, freio], atrito) {
  const comando = (t, x) => [limitar(-K.reduce((s, k, i) => s + k * x[i], 0), -20, 20), CORPO * G + mola * (0.5 + 0.04 * (1 - Math.cos(Math.PI * limitar((t - 2) / subida, 0, 1))) - x[4]) - freio * x[5]];
  const campo = ([x, a, v, w, L, dL, t]) => {
    const [F, U] = comando(t, [x, a, v, w, L, dL]), c = Math.cos(a), s = Math.sin(a), b = [F + CORPO * (L * s * w * w - 2 * dL * c * w), G * s - 2 * dL * w, U / CORPO - G * c + L * w * w];
    // Das duas últimas linhas saem aa e aL em função de ax; a primeira fecha a conta.
    const ax = (b[0] - CORPO * (c * b[1] + s * b[2])) / (CORPO + RODAS - CORPO * (c * c + s * s));
    return [v, w, ax, (b[1] - c * ax) / L, dL, b[2] - s * ax, 1];
  };
  let x = [0, (graus * Math.PI) / 180, 0, 0, 0.5, 0, 0];
  const linhas = [];
  for (let k = 0; k <= DUR / H; k++) {
    const [F, U] = comando(k * H, x), N = RODAS * G + U * Math.cos(x[1]);
    linhas.push({ x: x[0], a: x[1], L: x[4], F, N, cabe: atrito * Math.max(0, N) }); x = rk4(campo, x, H);
  }
  return linhas;
}

export default function (p) {
  const { COR, THREE } = p, CX = -0.12;
  p.linha([[-0.55, 0, 0], [1.3, 0, 0]], COR.apagado, 2);
  const roda = p.roda(0.1, 0.05, COR.risco), raio = p.caixote(0.17, 0.06, 0.02, COR.claro), perna = p.adicionar(new THREE.Group()), haste = p.caixote(0.035, 0.03, 1, COR.claro), corpo = p.caixote(0.2, 0.08, 0.13, COR.turquesa);
  perna.add(haste, corpo); roda.position.z = raio.position.z = perna.position.z = 0.1; raio.position.y = -0.04;
  p.linha([[-0.36, 0.1, 0.68], [0.12, 0.1, 0.68]], COR.apagado, 1.5, { tracejada: true }); p.rotulo('58 cm do eixo', [-0.12, 0, 0.8]);
  const puxa = p.seta([0, 0, 0], [0.1, 0, 0], COR.turquesa, 0.01), g = grafico(p, { em: [0.42, 0, 0.16], largura: 0.72, altura: 0.6, t: [0, DUR], v: [0, 35] });
  const teto = g.curva(COR.laranja, 3), usa = g.curva(COR.turquesa, 4), falta = p.linha([], COR.vermelho, 6), marca = g.marca(COR.claro, 0.012), nTeto = p.rotulo('o piso dá', [0, 0, 0], COR.laranja), nUsa = p.rotulo('ele usa', [0, 0, 0], COR.turquesa);
  p.rotulo('tração em 5 s', [0.42, 0, 0.86]).center.set(0, 0.5);
  const muda = { aoMudar: () => p.recomecar() }, inclina = p.faixa('Começa inclinado', { min: 0, max: 9, passo: 1, valor: 4, unidade: '°', ...muda }), subida = p.escolha('Levanta 8 cm', [['calma', 'Em 1 s, mola macia'], ['pressa', 'Em 0,1 s, mola macia'], ['dura', 'Em 0,1 s, mola dura']], muda), atrito = p.faixa('Atrito do piso', { min: 0.1, max: 1, passo: 0.05, valor: 0.6, ...muda });
  const ln = p.leitura('Menor peso no chão'), lm = p.leitura('Menor margem por roda'), lq = p.leitura('O piso aguenta?');
  let q;
  p.inicio(() => {
    q = levantar(inclina.valor, SUBIDAS[subida.valor], atrito.valor); g.v = [0, Math.max(20, 1.15 * Math.max(...q.map((l) => Math.max(l.cabe, Math.abs(l.F)))))];
    teto.dados(q.map((l, k) => [k * H, l.cabe])); usa.dados(q.map((l, k) => [k * H, Math.abs(l.F)]));
    const mal = q.map((l, k) => [k, Math.abs(l.F) - l.cabe]).filter(([, d]) => d > 0), fim = mal.findIndex(([k], i) => i && k !== mal[i - 1][0] + 1), trecho = fim < 0 ? mal : mal.slice(0, fim);
    falta.pontos(trecho.map(([k]) => { const [x, , z] = g.ponto(k * H, Math.abs(q[k].F)); return [x, -0.02, z]; }));
    nTeto.position.set(1.02, 0, g.ponto(0, q.at(-1).cabe)[2] + 0.05); nUsa.position.set(1.02, 0, 0.21);
    ln(`${br(Math.min(...q.map((l) => l.N)), 1)} N`); lm(`${br(Math.min(...q.map((l) => l.cabe - Math.abs(l.F))) / 2, 1)} N`); lq(mal.length ? `não, aos ${br(mal[0][0] * H, 2)} s` : 'sim');
  });
  repetir(p, DUR, (t) => {
    const l = q[Math.min(q.length - 1, Math.round(t / H))], x = CX + l.x; roda.position.x = raio.position.x = perna.position.x = x; raio.rotation.y = l.x / 0.1; perna.rotation.y = l.a; haste.scale.z = l.L; haste.position.z = l.L / 2; corpo.position.z = l.L;
    puxa.mover([x, -0.1, 0.012], [x + l.F / 60, -0.1, 0.012]); marca.em(t, Math.abs(l.F));
  }, { pausa: 1 });
}
