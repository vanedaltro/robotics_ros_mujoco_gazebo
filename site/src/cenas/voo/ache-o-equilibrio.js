import { br } from '../palco.js';
import { GRAU, montarAviao } from './_comum.js';
import { MASSA, PESO, cargas, derivada, equilibrio, pontoDeVoo } from './_aviao.js';

export const descricao = 'Um avião visto de lado, com as quatro forças do voo reto. Você escolhe a velocidade e tenta zerar a sobra de força e de giro com ângulo de ataque, profundor e tração.';
export const dica = 'Tente equilibrar na mão: primeiro o ângulo, até a sustentação empatar com o peso; depois o profundor; por fim, a tração. Aí mude a velocidade e veja quem precisa mudar.';
export const opcoes = { camera: [0.1, -3.6, 0.55], alvo: [0, 0, 0.05], proporcao: 1.5 };

const V0 = 14, K = 1 / 21;
/** O que sobra no voo escolhido: força para a frente e para cima (N) e aceleração do nariz (rad/s²). */
export function sobras(V, alfa, prof, tracao) {
  const d = derivada(...pontoDeVoo(V, 0, alfa, prof, tracao)), c = Math.cos(alfa), s = Math.sin(alfa);
  return [MASSA * (c * d[3] + s * d[5]), MASSA * (s * d[3] - c * d[5]), d[10]];
}

export default function (p) {
  const { COR } = p;
  const aviao = montarAviao(p), seta = (cor, texto) => ({ s: p.seta([0, 0, 0], [0, 0, 1], cor, 0.016), r: p.rotulo(texto, [0, 0, 0], cor) });
  const L = seta(COR.turquesa, 'sustentação'), W = seta(COR.apagado, 'peso'), T = seta(COR.laranja, 'tração'), D = seta(COR.claro, 'arrasto'), giro = seta(COR.laranja, ''), aviso = p.rotulo('', [-0.85, 0, 0.75]);
  const vel = p.faixa('Velocidade', { min: 7, max: 20, passo: 0.5, valor: V0, unidade: 'm/s' });
  const alfa = p.faixa('Ângulo de ataque', { min: -3, max: 14, passo: 0.05, valor: 4, unidade: '°', casas: 2 });
  const prof = p.faixa('Profundor', { min: -10, max: 6, passo: 0.05, valor: 0, unidade: '°', casas: 2 });
  const tracao = p.faixa('Tração', { min: 0, max: 8, passo: 0.05, valor: 1, unidade: 'N', casas: 2 });
  p.botao('Achar o equilíbrio', () => { const [a, e, t] = equilibrio(vel.valor); alfa.definir(a / GRAU); prof.definir(e / GRAU); tracao.definir(t); });
  const lf = p.leitura('Sobra para a frente'), lc = p.leitura('Sobra para cima'), lg = p.leitura('Aceleração do nariz');
  p.quadro((_, dt) => {
    const a = alfa.valor * GRAU, e = prof.valor * GRAU, V = vel.valor, f = cargas([V * Math.cos(a), 0, V * Math.sin(a)], [0, 0, 0], [e, 0, 0]), [fx, fz, q] = sobras(V, a, e, tracao.valor);
    aviao.grupo.rotation.y = -a; aviao.defletir(e, 0, 0); aviao.helice.rotation.x += 12 * dt;
    const y = -0.3, por = (o, de, para, fora) => { o.s.mover(de, para); o.r.position.set(para[0] + fora[0], y, para[2] + fora[1]); };
    const alto = Math.max(-1.1, Math.min(1.02, f.L * K));
    por(L, [0, y, 0], [0, y, alto], [0.34, 0]); por(W, [0, y, 0], [0, y, -PESO * K], [0.22, 0]);
    por(T, [0.42, y, 0.42 * Math.sin(a)], [0.42 + tracao.valor * 0.13 * Math.cos(a) + 0.001, y, (0.42 + tracao.valor * 0.13) * Math.sin(a)], [0.05, 0.13]); por(D, [-0.9, y, 0], [-0.9 - f.D * 0.13, y, 0], [0, -0.13]);
    const vira = Math.max(-0.5, Math.min(0.5, 0.06 * q)); por(giro, [0.62, y, 0.62 * Math.sin(a)], [0.62, y, 0.62 * Math.sin(a) + vira], [0.12, vira > 0 ? 0.1 : -0.1]);
    giro.s.visible = Math.abs(q) > 0.3; giro.r.visible = giro.s.visible; giro.r.texto(q > 0 ? 'nariz sobe' : 'nariz desce');
    aviso.texto(f.CL > 1.2 ? 'a asa de verdade já estolou' : Math.abs(fx) < 0.05 && Math.abs(fz) < 0.2 && Math.abs(q) < 0.1 ? 'equilibrado' : '');
    lf(`${br(fx, 2)} N`); lc(`${br(fz, 2)} N`); lg(`${br(q, 2)} rad/s²`);
  });
}
