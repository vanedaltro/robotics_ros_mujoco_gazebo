import { br } from '../palco.js';
import { grafico, repetir } from '../controle/_comum.js';
import { sorteador } from './_comum.js';

export const descricao = 'Um drone perde o receptor de posição por alguns segundos, e a primeira leitura da volta vem errada. A cena mostra o drone, onde o filtro acha que ele está, a dúvida declarada e o erro no tempo.';
export const dica = 'Abra o portão e veja o filtro engolir o salto. Feche de novo e baixe o salto para 0,3 m: esse passa pelo portão, e o filtro não se recupera mais.';
export const opcoes = { plano: true, altura: 3.2, alvo: [0, 0, 0.62], proporcao: 1.35 };

const H = 0.05, SIGMA = 0.025, LIMITE = 10.83, T = 15, SOME = 4;
/** O voo em uma dimensão do capítulo. O sorteio é outro, então a última casa muda. */
export function voar({ portao = true, folga = 0.15, apagao = 3, vies = 0.02, salto = 3 }) {
  const s = sorteador(74), volta = SOME + apagao; let r = [0, 0], x = [0, 0], P = [1e-4, 0, 1e-4]; const lista = [], q = folga ** 2, g = [H * H / 2, H]; // P guarda P00, P01 e P11
  for (let k = 0; k < Math.round(T / H); k++) {
    const t = k * H; let nis = null, usou = false, leu = null;
    if (t < SOME - 1e-9 || t >= volta - 1e-9) {
      const z = r[0] + s.normal(0, SIGMA) + (Math.abs(t - volta) < H / 2 ? salto : 0), nu = z - x[0], S = P[0] + SIGMA ** 2; nis = (nu * nu) / S; leu = z - r[0]; usou = !portao || nis < LIMITE;
      if (usou) { const K = [P[0] / S, P[1] / S]; x = [x[0] + K[0] * nu, x[1] + K[1] * nu]; P = [P[0] - K[0] * P[0], P[1] - K[0] * P[1], P[2] - K[1] * P[1]]; }
    }
    lista.push({ t, erro: x[0] - r[0], sigma: Math.sqrt(P[0]), nis, usou, leu }); const a = Math.sin(t), m = a + vies + s.normal(0, 0.02); r = [r[0] + H * r[1] + g[0] * a, r[1] + H * a]; x = [x[0] + H * x[1] + g[0] * m, x[1] + H * m];
    P = [P[0] + 2 * H * P[1] + H * H * P[2] + q * g[0] ** 2, P[1] + H * P[2] + q * g[0] * g[1], P[2] + q * g[1] ** 2];
  }
  return lista;
}

export default function (p) {
  const { COR, THREE } = p, E = 0.5, ZD = -0.35;
  const drone = (cor, opacidade) => { const g = p.adicionar(new THREE.Group()), pecas = [p.caixote(0.3, 0.12, 0.09, cor), p.caixote(0.62, 0.05, 0.03, cor), ...[-0.3, 0.3].map((x) => { const h = p.caixote(0.26, 0.05, 0.015, COR.claro); h.position.set(x, 0, 0.07); return h; })]; if (opacidade) pecas.forEach((m) => { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = opacidade; }); g.add(...pecas); return g; };
  const real = drone(COR.turquesa), acha = drone(COR.laranja, 0.55), duvida = p.caixote(1, 0.04, 0.05, COR.laranja), leitura = p.bola(0.05, COR.claro), estado = p.rotulo('', [0, 0, 0.24]); real.position.set(0, 0.2, ZD); duvida.position.y = 0.05;
  p.linha([[-1.75, 0.2, -0.75], [1.75, 0.2, -0.75]], COR.apagado, 1.5); for (const m of [-3, -2, -1, 0, 1, 2, 3]) p.rotulo(m === 3 ? '3 m' : br(m, 0), [m * E, 0, -0.88]);
  p.rotulo('verde: onde está', [-1.75, 0, 0.04], COR.turquesa).center.set(0, 0.5); p.rotulo('laranja: onde acha', [1.75, 0, 0.04], COR.laranja).center.set(1, 0.5);
  const g = grafico(p, { em: [-1.6, 0, 0.62], largura: 3.2, altura: 1.25, t: [0, T], v: [-0.6, 3] }), faixa = p.caixote(1, 0.01, 1.25, COR.apagado); faixa.material.transparent = true; faixa.material.opacity = 0.25; g.nivel(0, COR.turquesa); p.rotulo('erro do filtro e dúvida (±3σ)', [-1.6, 0, 2.02]).center.set(0, 0.5); p.rotulo('sem posição', g.ponto(SOME, 2.8)).center.set(-0.05, 0.5);
  const alto = g.curva(COR.amarelo, 1.5), baixo = g.curva(COR.amarelo, 1.5), curva = g.curva(COR.laranja, 3), ponto = g.marca(COR.claro, 0.012);
  const muda = { aoMudar: () => p.recomecar() }, portao = p.escolha('Portão', [['sim', 'Fechado: barra surpresas'], ['nao', 'Aberto: aceita tudo']], muda), salto = p.faixa('Salto da primeira leitura', { min: 0, max: 3, passo: 0.1, valor: 3, unidade: 'm', ...muda }), apagao = p.faixa('Tempo sem posição', { min: 1, max: 6, passo: 0.5, valor: 3, unidade: 's', ...muda }), vies = p.faixa('Viés do acelerômetro', { min: 0, max: 0.08, passo: 0.01, valor: 0.02, unidade: 'm/s²', ...muda }), folga = p.faixa('Folga dada ao modelo', { min: 0.05, max: 0.3, passo: 0.05, valor: 0.15, unidade: 'm/s²', ...muda });
  const ln = p.leitura('Surpresa na volta (limite 10,83)'), lm = p.leitura('Maior erro'), la = p.leitura('Leituras aceitas após a volta'); let dados;
  p.inicio(() => {
    const volta = SOME + apagao.valor; dados = voar({ portao: portao.valor === 'sim', folga: folga.valor, apagao: apagao.valor, vies: vies.valor, salto: salto.valor }); curva.dados(dados.map((d) => [d.t, d.erro])); alto.dados(dados.map((d) => [d.t, 3 * d.sigma])); baixo.dados(dados.map((d) => [d.t, -3 * d.sigma]));
    const a = g.ponto(SOME, 0)[0], b = g.ponto(volta, 0)[0]; faixa.scale.x = b - a; faixa.position.set((a + b) / 2, 0.2, 0.62 + 1.25 / 2); const depois = dados.filter((d) => d.t >= volta - 1e-9); ln(br(depois[0].nis, 1)); lm(`${br(Math.max(...dados.map((d) => Math.abs(d.erro))), 2)} m`); la(`${br((100 * depois.filter((d) => d.usou).length) / depois.length, 0)}%`);
  });
  repetir(p, T - H, (t) => {
    const d = dados[Math.min(dados.length - 1, Math.floor(t / H + 1e-9))], x = Math.max(-3.3, Math.min(3.3, d.erro)) * E; acha.position.set(x, -0.05, ZD); duvida.position.set(x, 0, ZD - 0.18); duvida.scale.x = Math.max(0.03, Math.min(3, 6 * d.sigma * E)); ponto.em(d.t, d.erro);
    leitura.visible = d.leu !== null; leitura.material.color.set(d.usou ? COR.claro : COR.vermelho); leitura.position.set(Math.max(-3.3, Math.min(3.3, d.leu ?? 0)) * E, -0.2, ZD + 0.2); estado.texto(d.leu === null ? 'sem posição' : d.usou ? 'leitura aceita' : 'leitura barrada'); estado.position.set(0, 0, 0.24);
  }, { ritmo: 1.5 });
}
