import { br, limitar } from '../palco.js';

export const descricao = 'Um campo de velocidades visto de cima, com partículas que o seguem, uma rodinha de pás e um anel de tinta que você leva para qualquer ponto.';
export const dica = 'A rodinha gira se há rotacional; o anel de tinta cresce ou encolhe se há divergência. No último campo tudo dá a volta na origem e mesmo assim a rodinha não gira.';
export const opcoes = { camera: [0, -3.3, 5.6], alvo: [0, -0.1, 0] };

const L = 2, N = 260;
export const CAMPOS = [
  { nome: '(−y, x)', v: (x, y) => [-y, x], div: () => 0, rot: () => 2 },
  { nome: '(x, y)', v: (x, y) => [x, y], div: () => 2, rot: () => 0 },
  { nome: '(y, 0)', v: (x, y) => [y, 0], div: () => 0, rot: () => -1 },
  { nome: '(xy, −x²)', v: (x, y) => [x * y, -x * x], div: (x, y) => y, rot: (x) => -3 * x },
  { nome: '(−y, x)/r²', v: (x, y) => { const r = Math.max(x * x + y * y, 0.03); return [-y / r, x / r]; }, div: () => 0, rot: () => 0 },
];

export default function (p) {
  const { THREE, COR } = p;
  let qual = 0;
  const GRADE = [-1.6, -0.8, 0, 0.8, 1.6], setas = GRADE.flatMap((x) => GRADE.map((y) => ({ x, y, s: p.seta([x, y, 0], [x, y, 1], COR.apagado, 0.012) })));
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 6); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  p.adicionar(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: COR.azul, transparent: true, opacity: 0.75 }))).frustumCulled = false;
  const sorteio = () => (Math.random() * 2 - 1) * L * 1.05, graos = Array.from({ length: N }, () => ({ x: sorteio(), y: sorteio(), vida: Math.random() * 3 }));
  p.linha([[-L, 0, 0], [L, 0, 0]], COR.risco, 1.5); p.linha([[0, -L, 0], [0, L, 0]], COR.risco, 1.5); p.rotulo('x', [L + 0.12, 0, 0]); p.rotulo('y', [0, L + 0.12, 0]);
  const roda = p.adicionar(new THREE.Group());
  [0, 1].forEach((i) => { const pa = p.caixote(0.36, 0.035, 0.12, COR.claro); pa.rotation.z = (i * Math.PI) / 2; roda.add(pa); });
  const marca = p.caixote(0.12, 0.05, 0.13, COR.laranja); marca.position.x = 0.13; roda.add(marca);
  const tinta = p.linha([], COR.turquesa, 4); let anel = [], idade;
  const chave = p.botao('', () => { qual = (qual + 1) % CAMPOS.length; p.recomecar(); }, { destaque: true });
  const px = p.faixa('Rodinha em x', { min: -1.5, max: 1.5, passo: 0.1, valor: 1, aoMudar: soltarTinta }), py = p.faixa('Rodinha em y', { min: -1.5, max: 1.5, passo: 0.1, valor: 0.5, aoMudar: soltarTinta });
  const div = p.leitura('Divergência'), rot = p.leitura('Rotacional'), area = p.leitura('Área da tinta');

  function soltarTinta() { idade = 0; anel = Array.from({ length: 49 }, (_, i) => [px.valor + 0.26 * Math.cos((i * Math.PI) / 24), py.valor + 0.26 * Math.sin((i * Math.PI) / 24)]); }
  p.inicio(() => {
    const { nome, v } = CAMPOS[qual]; chave.textContent = `Campo ${nome}: trocar`;
    setas.forEach(({ x, y, s }) => { const [a, b] = v(x, y), k = Math.min(0.26, 0.7 / (Math.hypot(a, b) + 1e-9)); s.mover([x, y, 0], [x + k * a, y + k * b, 0]); });
    roda.rotation.z = 0; soltarTinta();
  });
  p.fisica(0.01, (h) => {
    const k = h * 0.5, { v, rot: r } = CAMPOS[qual], anda = ([x, y]) => { const [a, b] = v(x, y), [c, d] = v(x + (k * a) / 2, y + (k * b) / 2); return [x + k * c, y + k * d]; };
    graos.forEach((g) => { [g.x, g.y] = anda([g.x, g.y]); if ((g.vida -= h) < 0 || Math.abs(g.x) > L * 1.1 || Math.abs(g.y) > L * 1.1) Object.assign(g, { x: sorteio(), y: sorteio(), vida: 1 + 2 * Math.random() }); });
    // Uma rodinha pequena gira com metade do rotacional.
    roda.rotation.z += (k * r(px.valor, py.valor)) / 2;
    idade += h; if (idade < 1) anel = anel.map(anda); else if (idade > 1.6) soltarTinta();
  });
  p.quadro(() => {
    const campo = CAMPOS[qual];
    graos.forEach((g, i) => { const [a, b] = campo.v(g.x, g.y), k = limitar(0.12, 0, 0.3 / (Math.hypot(a, b) + 1e-9)); pos.set([g.x - k * a, g.y - k * b, 0.01, g.x, g.y, 0.01], i * 6); });
    geo.attributes.position.needsUpdate = true;
    roda.position.set(px.valor, py.valor, 0.06); tinta.pontos(anel.map(([x, y]) => [x, y, 0.03]));
    const soma = (ps) => Math.abs(ps.slice(1).reduce((s, [x, y], i) => s + ps[i][0] * y - ps[i][1] * x, 0)) / 2;
    div(br(campo.div(px.valor, py.valor), 1)); rot(br(campo.rot(px.valor, py.valor), 1)); area(`${br((100 * soma(anel)) / (Math.PI * 0.26 ** 2), 0)}%`);
  });
}
