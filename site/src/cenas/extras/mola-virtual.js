import { br, rk4 } from '../palco.js';

export const descricao = 'Um braço de dois elos segura um ponto como se houvesse uma mola ali. Um empurrão de 5 newtons durante 1 segundo desvia a mão, que depois volta.';
export const dica = 'Os motores fingem ser a mola laranja: K é o quanto ela resiste e o amortecimento, o quanto ela balança. Compare o desvio máximo com o F/K de quando tudo fica parado.';
export const opcoes = { camera: [0.35, -1.75, 0.75], alvo: [-0.02, 0, 0.3] };

const M = 1, F = 5, ELO = 0.42, BASE = [-0.55, 0.08], ALVO = 0.05, Z = 0.36;
export const derivada = (K, zeta, forca) => ([x, v]) => [v, (forca - 2 * zeta * Math.sqrt(M * K) * v - K * x) / M];

export default function (p) {
  const { COR } = p;
  p.piso(4, 20);
  const pe = p.caixote(0.16, 0.16, BASE[1], COR.apagado); pe.position.set(BASE[0], 0, BASE[1] / 2);
  const elos = [p.linha([], COR.claro, 9), p.linha([], COR.claro, 7)], cotovelo = p.bola(0.032, COR.apagado), mao = p.bola(0.04, COR.turquesa); p.bola(0.036, COR.apagado).position.set(BASE[0], 0, BASE[1]);
  p.linha([[ALVO, 0, Z - 0.16], [ALVO, 0, Z + 0.16]], COR.turquesa, 2, { tracejada: true }); p.rotulo('ponto desejado', [ALVO, 0, Z + 0.21], COR.turquesa);
  const mola = p.linha([], COR.laranja, 3), seta = p.seta([0, 0, 0], [1, 0, 0], COR.claro, 0.012), nome = p.rotulo('5 N', [0, 0, 0], COR.claro);
  const parede = p.caixote(0.02, 0.12, 0.12, COR.apagado); parede.position.set(ALVO + 0.52, 0, Z);
  const K = p.faixa('Rigidez K', { min: 15, max: 200, passo: 5, valor: 20, unidade: 'N/m', aoMudar: () => p.recomecar() });
  const zeta = p.faixa('Amortecimento (1 = crítico)', { min: 0.1, max: 2, passo: 0.1, valor: 1 });
  p.botao('Empurrar', () => { inicio = t; maximo = 0; }, { destaque: true });
  const desvio = p.leitura('Desvio'), pico = p.leitura('Desvio máximo'), parado = p.leitura('Parado seria F/K');
  let x, t, inicio, maximo;
  const empurrando = () => t >= inicio && t < inicio + 1;

  p.inicio(() => { x = [0, 0]; t = 0; inicio = 1; maximo = 0; });
  p.fisica(0.002, (h) => { x = rk4(derivada(K.valor, zeta.valor, empurrando() ? F : 0), x, h); t += h; maximo = Math.max(maximo, x[0]); });
  p.quadro(() => {
    const m = [ALVO + x[0], Z], dx = m[0] - BASE[0], dz = m[1] - BASE[1], d = Math.min(Math.hypot(dx, dz), 2 * ELO - 1e-4), ang = Math.atan2(dz, dx) + Math.acos(d / (2 * ELO));
    const c = [BASE[0] + ELO * Math.cos(ang), 0, BASE[1] + ELO * Math.sin(ang)];
    elos[0].pontos([[BASE[0], 0, BASE[1]], c]); elos[1].pontos([c, [m[0], 0, m[1]]]); cotovelo.position.set(...c); mao.position.set(m[0], 0, m[1]);
    const fim = ALVO + 0.51, voltas = 24;
    mola.pontos(Array.from({ length: voltas + 1 }, (_, i) => [m[0] + ((fim - m[0]) * i) / voltas, 0, Z + (i > 1 && i < voltas - 1 ? (i % 2 ? 0.03 : -0.03) : 0)]));
    seta.visible = nome.visible = empurrando();
    if (seta.visible) { seta.mover([m[0] - 0.26, 0, Z], [m[0] - 0.04, 0, Z]); nome.position.set(m[0] - 0.2, 0, Z + 0.06); }
    desvio(`${br(100 * x[0], 2)} cm`); pico(`${br(100 * maximo, 2)} cm`); parado(`${br((100 * F) / K.valor, 2)} cm`);
  });
}
