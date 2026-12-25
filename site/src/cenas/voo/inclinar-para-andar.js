import { br } from '../palco.js';
import { GRAU, montarDrone, rastro } from './_comum.js';

export const descricao = 'Um drone solto no ar com a inclinação que você escolher. O empuxo acompanha o corpo, e as componentes dele mostram quanto empurra para a frente e quanto segura o peso.';
export const dica = 'Com o empuxo igual ao peso, incline e veja o drone afundar. Depois mude para o empuxo corrigido. Por fim, ligue um vento de 5 m/s e ache a inclinação que segura o drone no lugar.';
export const opcoes = { camera: [0, -4.2, 1.45], alvo: [0, 0, 1.15], proporcao: 1.45 };

const M = 1.2, G = 9.81, ARRASTO = [0.08, 0.14], ESCALA = 1 / 15, DURACAO = 1.6;

/** Acelerações para a frente e para cima do drone inclinado de theta (rad), com velocidade [vx, vz] e vento em x. */
export function aceleracao(theta, corrigido, [vx, vz], vento) {
  const T = corrigido ? (M * G) / Math.cos(theta) : M * G, c = Math.cos(theta), s = Math.sin(theta);
  // velocidade em relação ao ar, nos eixos do corpo; o arrasto freia cada componente
  const u = c * (vx - vento) - s * vz, w = s * (vx - vento) + c * vz;
  const fu = -ARRASTO[0] * Math.abs(u) * u, fw = T - ARRASTO[1] * Math.abs(w) * w;
  return { T, ax: (c * fu + s * fw) / M, az: (-s * fu + c * fw) / M - G };
}

export default function (p) {
  const { COR } = p;
  const drone = montarDrone(p, 0.36), caminho = rastro(p, COR.apagado, 400);
  p.linha([[-2.6, 0, 1.2], [2.6, 0, 1.2]], COR.risco, 1.5, { tracejada: true });
  const seta = (cor, texto) => ({ s: p.seta([0, 0, 0], [0, 0, 0.5], cor, 0.02), r: p.rotulo(texto, [0, 0, 0], cor) });
  const empuxo = seta(COR.turquesa, 'empuxo'), peso = seta(COR.apagado, 'peso'), frente = seta(COR.laranja, 'empurra'), cima = seta(COR.claro, 'segura');
  const ar = Array.from({ length: 5 }, (_, i) => ({ s: p.seta([0, 0, 0], [0.3, 0, 0], COR.risco, 0.012), x: -2.4 + i, z: 0.35 + 0.4 * ((i * 2) % 5) }));
  const graus = p.faixa('Arfagem', { min: -60, max: 60, passo: 1, valor: 20, unidade: '°', casas: 0, aoMudar: () => p.recomecar() });
  const modo = p.escolha('Empuxo', [['peso', 'Igual ao peso'], ['corrigido', 'Corrigido: peso ÷ cos θ']], { aoMudar: () => p.recomecar() });
  const vento = p.faixa('Vento', { min: 0, max: 8, passo: 0.5, valor: 0, unidade: 'm/s', aoMudar: () => p.recomecar() });
  const lf = p.leitura('Aceleração para a frente'), lv = p.leitura('Aceleração para cima'), le = p.leitura('Empuxo');
  let x, v, t;
  const partida = (ax) => (Math.abs(ax) < 0.8 ? 0 : -1.5 * Math.sign(ax));

  p.inicio(() => {
    const theta = graus.valor * GRAU, a = aceleracao(theta, modo.valor === 'corrigido', [0, 0], vento.valor);
    x = [partida(a.ax), 1.2]; v = [0, 0]; t = 0; caminho.limpar();
    lf(`${br(a.ax, 2)} m/s²`); lv(`${br(a.az, 2)} m/s²`); le(`${br(a.T, 2)} N, ${br((100 * a.T) / (M * G), 0)}% do peso`);
  });
  p.fisica(0.005, (h) => {
    if (t >= DURACAO || Math.abs(x[0]) > 1.55 || x[1] < 0.2) { t = Math.max(t, DURACAO) + h; if (t > DURACAO + 1) p.recomecar(); return; }
    const a = aceleracao(graus.valor * GRAU, modo.valor === 'corrigido', v, vento.valor);
    v = [v[0] + h * a.ax, v[1] + h * a.az]; x = [x[0] + h * v[0], x[1] + h * v[1]]; t += h;
    caminho.marcar([x[0], 0, x[1]]);
  });
  p.quadro((_, dt) => {
    const theta = graus.valor * GRAU, T = aceleracao(theta, modo.valor === 'corrigido', [0, 0], 0).T * ESCALA, dx = T * Math.sin(theta), dz = T * Math.cos(theta), [X, Z] = x, y = -0.12;
    drone.grupo.position.set(X, 0, Z); drone.grupo.rotation.y = theta; drone.girar(dt, Array(4).fill(495 * Math.sqrt(T / (M * G * ESCALA))));
    const por = (o, a, b, fora) => { o.s.mover(a, b); o.r.position.set(b[0] + fora[0], y, b[2] + fora[1]); };
    por(empuxo, [X, y, Z], [X + dx, y, Z + dz], [0.05, 0.1]); por(peso, [X, y, Z], [X, y, Z - M * G * ESCALA], [0, -0.1]);
    const lado = Math.sign(dx) || 1, mostra = Math.abs(dx) > 0.12;
    por(frente, [X, y, Z], [X + dx, y, Z], [0.1 * lado, -0.16]); por(cima, [X, y, Z], [X, y, Z + dz], [-0.36 * lado, -0.2]);
    for (const o of [frente, cima]) { o.s.visible = mostra; o.r.visible = mostra; }
    for (const a of ar) {
      a.x += vento.valor * dt * 0.3; if (a.x > 2.4) a.x -= 4.8;
      a.s.mover([a.x, 0.5, a.z], [a.x + 0.08 * vento.valor + 0.02, 0.5, a.z]); a.s.visible = vento.valor > 0;
    }
  });
}
