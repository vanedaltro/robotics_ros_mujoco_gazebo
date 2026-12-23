import { br } from '../palco.js';

export const descricao = 'Uma ponta presa por molas virtuais, dura em uma direção e mole na outra. O leitor gira o empurrão, e uma elipse mostra todos os lugares para onde a ponta pode ir com aquela força.';
export const dica = 'Empurre na diagonal: a ponta não vai para onde você empurra, vai para o lado mole. Iguale as durezas e a elipse vira círculo.';
export const opcoes = { plano: true, altura: 2.7, alvo: [0, 0, 0], proporcao: 1.5 };
export const estatica = true;

export const desvio = (f, ang, kx, kz) => [(f * Math.cos(ang)) / kx, (f * Math.sin(ang)) / kz];
export default function (p) {
  const { COR, THREE } = p, E = 0.1, disco = (r, cor) => { const m = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: cor, side: 2 }))); m.rotation.x = Math.PI / 2; return m; };
  const mola = (de, ate, voltas = 9, larg = 0.07) => { const dx = ate[0] - de[0], dz = ate[1] - de[1], l = Math.hypot(dx, dz), n = [-dz / l, dx / l]; return Array.from({ length: 2 * voltas + 3 }, (_, i, k = i / (2 * voltas + 2)) => { const s = i === 0 || i === 2 * voltas + 2 ? 0 : i % 2 ? larg : -larg; return [de[0] + k * dx + s * n[0], 0.05, de[1] + k * dz + s * n[1]]; }); };
  const mx = p.linha([], COR.apagado, 3), mz = p.linha([], COR.apagado, 3), elipse = p.linha([], COR.turquesa, 2.5); disco(0.03, COR.apagado); const bola = disco(0.06, COR.turquesa), seta = p.seta([0, -0.1, 0], [1, -0.1, 0], COR.laranja, 0.025), rf = p.rotulo('empurrão', [0, 0, 0], COR.laranja); p.rotulo('para onde a ponta vai', [0, 0, -1.22], COR.turquesa);
  const ang = p.faixa('Direção do empurrão', { min: 0, max: 360, passo: 5, valor: 45, unidade: '°', aoMudar: mostrar }), kx = p.faixa('Dureza na horizontal', { min: 500, max: 3000, passo: 100, valor: 3000, unidade: ' N/m', aoMudar: mostrar }), kz = p.faixa('Dureza na vertical', { min: 500, max: 3000, passo: 100, valor: 500, unidade: ' N/m', aoMudar: mostrar });
  const ld = p.leitura('Desvio com 5 N'), la = p.leitura('Direção do desvio');
  function mostrar() {
    const a = (ang.valor * Math.PI) / 180, [x, z] = desvio(5, a, kx.valor, kz.valor), X = x * 1000 * E, Z = z * 1000 * E; bola.position.set(X, 0, Z); mx.pontos(mola([-1.75, 0], [X, Z])); mz.pontos(mola([0, 1.25], [X, Z], 7));
    elipse.pontos(Array.from({ length: 73 }, (_, i) => { const [u, v] = desvio(5, (i * Math.PI) / 36, kx.valor, kz.valor); return [u * 1000 * E, 0.02, v * 1000 * E]; })); const c = Math.cos(a), s = Math.sin(a); seta.mover([X - 0.65 * c, -0.1, Z - 0.65 * s], [X - 0.07 * c, -0.1, Z - 0.07 * s]); rf.position.set(X - 0.8 * c, -0.1, Z - 0.75 * s);
    ld(`${br(1000 * Math.hypot(x, z), 1)} mm`); la(`${br((((Math.atan2(z, x) * 180) / Math.PI) + 360) % 360, 0)}°`); p.desenhar();
  }
  mostrar();
}
