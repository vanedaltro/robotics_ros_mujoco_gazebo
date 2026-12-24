import { br } from '../palco.js';

export const descricao = 'Dois carrinhos com o mesmo motor. O turquesa é o modelo que supõe roda sem patinar; o laranja respeita o limite do chão. Quando o torque passa do limite, a roda laranja gira em falso e ele fica para trás.';
export const dica = 'Com o robô leve sobre a roda, 0,4 N·m já patina. O modelo não reclama: continua dizendo 2 m/s². Aumente a normal ou baixe o torque até os dois andarem juntos.';
export const opcoes = { camera: [0.25, -3.3, 2.1], alvo: [0.2, 0, 0.05], proporcao: 1.6 };

const M = 1.5, R = 0.1, I = 0.005, MU = 0.5, ME = M + I / R ** 2, LARGADA = -1.5, FIM = 2.5, LENTO = 0.5; // kg, m, kg·m², -, kg, m, m, ritmo
const ESC = 0.075; // m de seta por N

export default function (p) {
  const { COR } = p;
  p.piso(8, 32);
  const carro = (y, cor, nome) => {
    const corpo = p.caixote(0.5, 0.3, 0.12, cor); corpo.position.set(0, y, 0.17);
    const rodas = [-0.16, 0.16].map((x) => { const r = p.roda(R, 0.04, COR.risco), m = p.caixote(R * 1.8, 0.045, 0.02, COR.claro); r.add(m); r.position.set(x, -0.18, -0.07); corpo.add(r); return r; });
    corpo.add(p.rotulo(nome, [0, 0.1, 0.2], cor));
    return { corpo, rodas, tracao: p.seta([0, 0, 0], [1, 0, 0], cor, 0.022), y };
  };
  const ideal = carro(0.5, COR.turquesa, 'modelo'), real = carro(-0.45, COR.laranja, 'robô');
  let t;
  const zerar = () => { t = 0; };
  const tau = p.faixa('Torque do motor', { min: 0.1, max: 1.5, passo: 0.05, valor: 0.4, unidade: 'N·m', aoMudar: zerar }), N = p.faixa('Normal na roda motriz', { min: 2, max: 15, passo: 0.5, valor: 5, unidade: 'N', aoMudar: zerar });
  const lerF = p.leitura('Tração pedida e limite'), lerA = p.leitura('Aceleração: modelo e robô'), lerS = p.leitura('A roda');
  p.inicio(zerar);
  p.quadro((_, dt) => {
    t += dt * LENTO;
    const a = tau.valor / R / ME, pede = M * a, limite = MU * N.valor, patina = pede > limite + 1e-9;
    const aR = patina ? limite / M : a, giro = patina ? (tau.valor - R * limite) / I : a / R, fim = Math.sqrt((2 * (FIM - LARGADA - 0.8)) / a);
    if (t > fim + 0.5) t = 0;
    const u = Math.min(t, fim);
    for (const [q, ac, w, F] of [[ideal, a, a / R, pede], [real, aR, giro, patina ? limite : pede]]) {
      const x = LARGADA + (ac * u * u) / 2; q.corpo.position.x = x;
      for (const r of q.rodas) r.rotation.y = (w * u * u) / 2;
      q.tracao.mover([x + 0.28, q.y - 0.2, 0.03], [x + 0.28 + F * ESC, q.y - 0.2, 0.03]);
    }
    real.corpo.material.color.set(patina ? COR.vermelho : COR.laranja);
    lerF(`${br(pede, 2)} e ${br(limite, 2)} N`); lerA(`${br(a, 2)} e ${br(aR, 2)} m/s²`); lerS(patina ? `patina: a borda faz ${br(giro * R, 1)} m/s²` : 'não patina');
  });
}
