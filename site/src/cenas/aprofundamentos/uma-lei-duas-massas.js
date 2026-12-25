import { br, limitar } from '../palco.js';

export const descricao = 'Três carrinhos em trilhos paralelos, de 1 kg, 2 kg e um terceiro de massa à sua escolha, usam o mesmo ganho do capítulo e partem a 1 metro do alvo.';
export const dica = 'Leve o terceiro para 0,5 e para 4 kg: ele chega, mas a promessa não vale mais. Depois ligue o empurrão e compare quem balança mais.';
export const opcoes = { camera: [-0.5, -3.1, 3.1], alvo: [0.35, 0, 0], proporcao: 1.45 };

const ARRASTO = 0.3, K = [-7.506, -8.57], P = [[2.480405, 1.660122], [1.660122, 2.186346]], GAMA = 0.584, H = 0.001;

/** A energia V do certificado cai em qualquer estado com esta massa? */
export function energiaCai(m) {
  const F = [[0, 1], [K[0] / m, (K[1] - ARRASTO) / m]], FP = [0, 1].map((i) => [0, 1].map((j) => F[0][i] * P[0][j] + F[1][i] * P[1][j]));
  const a = 2 * FP[0][0], b = FP[0][1] + FP[1][0], c = 2 * FP[1][1];
  return a + c < 0 && a * c - b * b > 0;
}
/** Maior amplificação de d para z = (posição; 0,25 u), varrendo as frequências, e a frequência em que acontece. */
export function piorGanho(m) {
  let pior = 0, em = 0;
  for (let w = 0; w <= 20; w += 0.01) {
    // posição ÷ d = 1 / (−w² + jw·b + k), e u = K0·posição + K1·jw·posição
    const re = -K[0] / m - w * w, im = (w * (ARRASTO - K[1])) / m, g = Math.sqrt((1 + 0.0625 * (K[0] ** 2 + (K[1] * w) ** 2)) / (re * re + im * im));
    if (g > pior) { pior = g; em = w; }
  }
  return [pior, em];
}

export default function (p) {
  const { COR } = p;
  p.piso(8, 16).position.z = -0.13;
  const caros = [[1, 0.75, COR.claro], [2, 0, COR.turquesa], [4, -0.75, COR.laranja]].map(([m, y, cor]) => {
    const g = new p.THREE.Group(), base = p.caixote(0.44, 0.3, 0.1, cor), carga = p.caixote(0.3, 0.24, 1, COR.apagado); g.add(base, carga);
    for (const x of [-0.14, 0.14]) for (const s of [-0.17, 0.17]) { const r = p.roda(0.07, 0.04, COR.risco); r.position.set(x, s, -0.06); g.add(r); }
    p.adicionar(g); p.linha([[-1, y, -0.12], [1.6, y, -0.12]], COR.risco, 2);
    return { m, y, g, carga, x: 1, v: 0, r: p.rotulo('', [0, 0, 0], cor) };
  });
  p.linha([[0, -1.1, -0.12], [0, 1.1, -0.12]], COR.laranja, 2, { tracejada: true }); p.rotulo('alvo', [0, -1.3, -0.1], COR.laranja);
  const massa = p.faixa('Terceiro carrinho', { min: 0.5, max: 4, passo: 0.1, valor: 4, unidade: 'kg', aoMudar: () => p.recomecar() });
  const teste = p.escolha('Teste', [['solta', 'Soltar a 1 m do alvo'], ['empurra', 'Empurrar no pior ritmo dele']], { aoMudar: () => p.recomecar() });
  const lg = p.leitura('Pior ganho do terceiro'), lp = p.leitura('Prometido'), lv = p.leitura('Massa na faixa de 1 a 2 kg?');
  let t, ritmo;
  p.inicio(() => { t = 0; caros[2].m = massa.valor; ritmo = caros.map((c) => piorGanho(c.m)); caros.forEach((c) => { c.x = teste.valor === 'solta' ? 1 : 0; c.v = 0; }); });
  p.fisica(H, (h) => {
    t += h; const solta = teste.valor === 'solta'; if (solta && t > 6) { p.recomecar(); return; }
    for (const c of caros) { const d = solta ? 0 : 0.7 * Math.cos(ritmo[2][1] * t); c.v += h * ((K[0] * c.x + K[1] * c.v - ARRASTO * c.v) / c.m + d); c.x += h * c.v; }
  });
  p.quadro(() => {
    for (const c of caros) { const alto = 0.1 + 0.09 * c.m; c.g.position.set(limitar(c.x, -1.5, 1.7), c.y, 0); c.carga.scale.z = alto; c.carga.position.z = 0.05 + alto / 2; c.r.position.set(c.g.position.x + 0.5, c.y, 0); c.r.texto(`${br(c.m, 1)} kg`); }
    lg(br(ritmo[2][0], 2)); lp(`até ${br(GAMA, 2)}`); lv(massa.valor >= 1 && massa.valor <= 2 ? 'sim, garantido' : `não: ${ritmo[2][0] > GAMA ? 'estourou' : 'funcionou, sem garantia'}`);
  });
}
