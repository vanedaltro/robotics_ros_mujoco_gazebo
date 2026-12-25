import { br } from '../palco.js';
import { G, KT, P } from './_motor.js';

export const descricao = 'Um motor deitado segura um braço no ângulo pedido, como se houvesse uma mola. Um peteleco tira o braço do lugar e ele volta. Com o encoder torto, a mola enfraquece e depois dispara.';
export const dica = 'Dê um peteleco, amoleça a mola e repita. Depois entorte o encoder: 12,9° no eixo já são 90° elétricos, e a mola some.';
export const opcoes = { camera: [0.0, -3.6, 3.1], alvo: [0.15, 0, 0.1], proporcao: 1.5 };

const J = 4e-4, IMAX = 15, ATRITO = 2e-4, WMAX = 390, H = 2e-4, D = 0.006; // kg·m², A, N·m·s/rad, rad/s, s, N·m·s/rad

export default function (p) {
  const { COR, THREE } = p; p.piso(7, 24).position.z = -0.35;
  const caixa = p.roda(0.55, 0.45, COR.risco); caixa.rotation.x = Math.PI / 2; caixa.position.z = -0.1; const braco = p.adicionar(new THREE.Group()), tampa = p.roda(0.5, 0.12, COR.claro), haste = p.caixote(1.5, 0.16, 0.1, COR.turquesa), peso = p.roda(0.17, 0.16, COR.turquesa);
  tampa.rotation.x = peso.rotation.x = Math.PI / 2; tampa.position.z = 0.2; haste.position.set(0.8, 0, 0.3); peso.position.set(1.55, 0, 0.3); braco.add(tampa, haste, peso);
  p.linha([[0.6, 0, 0.12], [1.95, 0, 0.12]], COR.laranja, 2, { tracejada: true }); p.rotulo('alvo', [2.1, 0, 0.12], COR.laranja); const mola = p.linha([], COR.laranja, 3);
  let a, w, solto, i;
  p.botao('Peteleco', () => { w = Math.min(w + 30, 60); }, { destaque: true });
  const K = p.faixa('Dureza da mola', { min: 0.05, max: 1, passo: 0.05, valor: 0.3, unidade: 'N·m/rad' }), erro = p.faixa('Encoder torto, no eixo', { min: 0, max: 18, passo: 0.1, valor: 0, unidade: '°', aoMudar: () => { if (solto) p.recomecar(); } });
  const lb = p.leitura('Braço'), li = p.leitura('Corrente em q'), lt = p.leitura('Torque de verdade');
  p.inicio(() => { a = 0; w = 12; i = 0; solto = false; });
  p.fisica(H, () => {
    if (solto) { w *= 1 - 3 * H; a += w * H; return; }
    i = Math.max(-IMAX, Math.min(IMAX, (-K.valor * a - D * w) / KT)); const T = KT * i * Math.cos(P * erro.valor * G);
    w += (H * (T - ATRITO * w)) / J; w = Math.max(-WMAX, Math.min(WMAX, w)); a += w * H; if (Math.abs(a) > 2.5 * Math.PI) { solto = true; i = 0; w = 14 * Math.sign(w); }
  });
  p.quadro(() => {
    braco.rotation.z = a; const n = 40, fim = Math.max(-2 * Math.PI, Math.min(2 * Math.PI, a)); mola.pontos(Math.abs(fim) > 0.02 && !solto ? Array.from({ length: n + 1 }, (_, k) => { const q = (fim * k) / n, r = 1.15 + 0.07 * Math.sin((k * Math.PI) / 2); return [r * Math.cos(q), r * Math.sin(q), 0.13]; }) : []);
    [haste, peso].forEach((o) => o.material.color.set(solto ? COR.vermelho : COR.turquesa)); lb(solto ? 'disparou: desliguei' : `${br(a / G, 0)}°`); li(`${br(i, 1)} A`); lt(solto ? 'motor desligado' : `${br(KT * i * Math.cos(P * erro.valor * G), 2)} N·m`);
  });
}
