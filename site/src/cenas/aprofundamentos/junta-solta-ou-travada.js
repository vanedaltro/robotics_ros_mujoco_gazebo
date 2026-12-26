import { br, limitar } from '../palco.js';

export const descricao = 'Duas hastes iguais, de 1 kg e 1 m, recebem o mesmo empurrão de 1 newton na ponta. Em uma, a junta está travada e a haste só anda. Na outra, a junta está solta e a haste também gira.';
export const dica = 'Empurre de lado e veja a haste solta fugir: a ponta acelera quatro vezes mais. Depois gire o empurrão até ficar ao longo da haste.';
export const opcoes = { camera: [0.2, -2.9, 3.7], alvo: [0.2, 0.1, 0], proporcao: 1.4 };

const M = 1, L = 1, GRAU = Math.PI / 180, F = 1, DURA = 0.7;

/** Massa que a mão sente na ponta: força ÷ aceleração da ponta na direção do empurrão. `ang` = 90° é de lado. */
export function massaSentida(ang, solta, m = M, l = L) {
  const lado = Math.sin(ang), I = (m * l * l) / 12;
  return 1 / (1 / m + (solta ? (lado * lado * (l / 2) ** 2) / I : 0));
}

export default function (p) {
  const { COR } = p;
  p.piso(7, 14).position.z = -0.08;
  const linhas = [[0.75, false, 'junta travada', COR.claro], [-0.75, true, 'junta solta', COR.turquesa]].map(([y, solta, nome, cor]) => {
    const g = new p.THREE.Group(), barra = p.caixote(L, 0.12, 0.09, cor), mao = p.roda(0.1, 0.2, solta ? COR.laranja : COR.apagado); mao.rotation.x = Math.PI / 2; g.add(barra); p.adicionar(g);
    p.linha([[0, y - 0.35, -0.07], [0, y + 0.35, -0.07]], COR.apagado, 2);
    return { y, solta, g, mao, seta: p.seta([0, 0, 0], [0, 0.3, 0], COR.laranja, 0.02), r: p.rotulo(nome, [-0.85, y + 0.1, 0], cor) };
  });
  const angulo = p.faixa('Direção do empurrão', { min: 0, max: 90, passo: 5, valor: 90, unidade: '°', casas: 0, aoMudar: () => p.recomecar() });
  const l1 = p.leitura('Travada parece ter'), l2 = p.leitura('Solta parece ter'), la = p.leitura('A ponta solta acelera');
  let t, corpos;
  p.inicio(() => { t = 0; corpos = linhas.map(() => ({ x: L / 2, y: 0, a: 0, vx: 0, vy: 0, w: 0 })); });
  p.fisica(0.002, (h) => {
    t += h; if (t > DURA / 0.35 + 1.2) { p.recomecar(); return; }
    if (t * 0.35 > DURA) return;
    const dt = h * 0.35, d = angulo.valor * GRAU, f = [F * Math.cos(d), F * Math.sin(d)];
    corpos.forEach((c, i) => {
      // A força age na ponta de trás da haste, a meia haste do centro. Ela acompanha a haste.
      const fx = f[0] * Math.cos(c.a) - f[1] * Math.sin(c.a), fy = f[0] * Math.sin(c.a) + f[1] * Math.cos(c.a);
      const rx = (-L / 2) * Math.cos(c.a), ry = (-L / 2) * Math.sin(c.a);
      c.vx += (dt * fx) / M; c.vy += (dt * fy) / M; if (linhas[i].solta) c.w += (dt * (rx * fy - ry * fx)) / ((M * L * L) / 12);
      c.x += dt * c.vx; c.y += dt * c.vy; c.a += dt * c.w;
    });
  });
  p.quadro(() => {
    const d = angulo.valor * GRAU;
    corpos.forEach((c, i) => {
      const { y, g, mao, seta } = linhas[i], px = c.x - (L / 2) * Math.cos(c.a), py = y + c.y - (L / 2) * Math.sin(c.a), e = d + c.a;
      g.position.set(c.x, y + c.y, 0); g.rotation.z = c.a; mao.position.set(px, py, 0);
      seta.mover([px - 0.5 * Math.cos(e), py - 0.5 * Math.sin(e), 0.12], [px - 0.1 * Math.cos(e), py - 0.1 * Math.sin(e), 0.12]);
    });
    const [a, b] = [false, true].map((s) => massaSentida(d, s)); l1(`${br(a, 2)} kg`); l2(`${br(b, 2)} kg`); la(`${br(limitar(a / b, 1, 4), 1)} vezes mais`);
  });
}
