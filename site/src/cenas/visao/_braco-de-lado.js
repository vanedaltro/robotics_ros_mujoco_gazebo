// O braço do capítulo 11.10 visto de lado, tocado a partir de gravações do MuJoCo: 5 números a cada 0,05 s.
const L1 = 0.3, L2 = 0.3, PULSO = 0.14, N = 5, ESCALA = [1e4, 1e4, 1e4, 1e5, 50];
export const abrir = (t) => { const b = Uint8Array.from(atob(t), (c) => c.charCodeAt(0)); return Float32Array.from(new Int16Array(b.buffer), (v, i) => v / ESCALA[i % N]); };
/** Valores no instante t, em s: três juntas (rad), esponja (m) e força (N). */
export function em(q, t) { const n = q.length / N, f = Math.min(n - 1, t * 20), k = Math.min(n - 2, Math.floor(f)), s = f - k; return Array.from({ length: N }, (_, i) => q[N * k + i] + s * (q[N * (k + 1) + i] - q[N * k + i])); }
export function ponta([a, b, c]) { const d = a + b, e = d + c; return [L1 * Math.cos(a) + L2 * Math.cos(d) + PULSO * Math.cos(e), 0.25 - L1 * Math.sin(a) - L2 * Math.sin(d) - PULSO * Math.sin(e)]; }

export function bracoDeLado(p, ferramenta) {
  const { COR, THREE } = p, no = (pai, x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); pai.add(g); return g; };
  const elo = (pai, l, r, cor) => { const geo = new THREE.CapsuleGeometry(r, l, 6, 16); geo.rotateZ(Math.PI / 2); const m = new THREE.Mesh(geo, p.material(cor)); m.position.x = l / 2; pai.add(m); return m; };
  const base = p.adicionar(new THREE.Group()), ombro = no(base, 0, 0.25), cotovelo = no(ombro, L1, 0), punho = no(cotovelo, L2, 0); elo(ombro, L1, 0.022, COR.claro); elo(cotovelo, L2, 0.018, COR.claro); elo(punho, PULSO - 0.045, 0.012, COR.apagado); punho.add(ferramenta);
  return ([a, b, c]) => { ombro.rotation.y = a; cotovelo.rotation.y = b; punho.rotation.y = c; };
}
