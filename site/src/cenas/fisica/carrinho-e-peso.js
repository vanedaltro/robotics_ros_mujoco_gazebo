import { br } from '../palco.js';

export const descricao = 'Um carrinho sobre a mesa é puxado por um fio que passa por uma polia e segura um peso pendurado. Setas mostram a tração no fio e a força da gravidade no peso.';
export const dica = 'Compare as duas setas do peso pendurado: se fossem iguais, ele não cairia. Deixe o carrinho bem pesado e veja a tração chegar perto do peso.';
export const opcoes = { camera: [0.4, -4.2, 1.7], alvo: [0.35, 0, 0.8], proporcao: 1.45 };

const G = 9.81, CURSO = 0.85, POLIA = [1.15, 0, 1.24], K = 0.022; // metros de seta por newton

/** Aceleração e tração do capítulo: a = m g / (M + m) e S = M a. */
export const resolver = (M, m) => { const a = (m * G) / (M + m); return { a, S: M * a }; };

export default function (p) {
  const { COR } = p; p.piso(6, 24);
  const mesa = p.caixote(2.1, 0.7, 0.08, COR.risco); mesa.position.set(0, 0, 0.96);
  for (const x of [-0.9, 0.9]) { const pe = p.caixote(0.08, 0.6, 0.92, COR.risco); pe.position.set(x, 0, 0.46); }
  const carro = p.caixote(1, 0.4, 1, COR.turquesa), rodas = [-0.12, 0.12].map(() => p.roda(0.05, 0.44, COR.claro)), peso = p.caixote(1, 1, 1, COR.laranja);
  const polia = p.roda(0.08, 0.08, COR.claro); polia.position.set(...POLIA); const raio = p.caixote(0.13, 0.09, 0.025, COR.risco); polia.add(raio);
  const fio = p.linha([], COR.claro, 2.5);
  const sCarro = p.seta([0, 0, 0], [1, 0, 0], COR.amarelo, 0.022), sPeso = p.seta([0, 0, 0], [0, 0, 1], COR.amarelo, 0.022), sG = p.seta([0, 0, 0], [0, 0, -1], COR.azul, 0.022);
  const nS = p.rotulo('tração', [0, 0, 0], COR.amarelo), nG = p.rotulo('gravidade', [0, 0, 0], COR.azul);
  const refazer = { aoMudar: () => p.recomecar() };
  const M = p.faixa('Carrinho', { min: 1, max: 20, passo: 1, valor: 3, unidade: 'kg', ...refazer }), m = p.faixa('Peso pendurado', { min: 1, max: 5, passo: 0.5, valor: 2, unidade: 'kg', ...refazer });
  const la = p.leitura('Aceleração'), ls = p.leitura('Tração'), lg = p.leitura('Gravidade no peso');
  let x, v, parado;
  p.inicio(() => { x = v = parado = 0; });
  p.fisica(0.001, (h) => {
    if (x >= CURSO) { parado += h; if (parado > 1.2) p.recomecar(); return; }
    const { a } = resolver(M.valor, m.valor); x += h * v + (h * h * a) / 2; v += h * a;
  });
  p.quadro(() => {
    const { a, S } = resolver(M.valor, m.valor), lado = 0.2 + 0.025 * m.valor, comp = 0.34 + 0.01 * M.valor, alto = 0.16 + 0.008 * M.valor, X = -0.78 + x, z = 1.0 - x;
    carro.scale.set(comp, 1, alto); carro.position.set(X, 0, 1.1 + alto / 2 - 0.02); rodas.forEach((r, i) => { r.position.set(X + (i ? 1 : -1) * 0.12, 0, 1.05); });
    const alturaFio = POLIA[2] + 0.08, px = POLIA[0] + 0.08; polia.rotation.y = x / 0.08;
    peso.scale.set(lado, lado, lado); peso.position.set(px, 0, z - lado / 2);
    fio.pontos([[X + comp / 2, 0, alturaFio], [POLIA[0], 0, alturaFio], [px, 0, POLIA[2]], [px, 0, z]]);
    sCarro.mover([X + comp / 2, -0.25, alturaFio], [X + comp / 2 + K * S, -0.25, alturaFio]); sPeso.mover([px + 0.25, 0, z - lado / 2], [px + 0.25, 0, z - lado / 2 + K * S]); sG.mover([px + 0.25, 0, z - lado / 2], [px + 0.25, 0, z - lado / 2 - K * m.valor * G]);
    nS.position.set(px + 0.55, 0, z - lado / 2 + 0.55 * K * S); nG.position.set(px + 0.6, 0, z - lado / 2 - 0.55 * K * m.valor * G);
    la(`${br(a, 2)} m/s²`); ls(`${br(S, 1)} N`); lg(`${br(m.valor * G, 1)} N`);
  });
}
