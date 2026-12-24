// O braço de cinco juntas do projeto 11.8, com peças soltas, tocado a partir de gravações do MuJoCo.
export const bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
export const angulos = (t) => Float32Array.from(new Int16Array(bytes(t).buffer), (v) => v / 10000);
const N = 28, L1 = 0.3, L2 = 0.3;

/** Monta braço e peças (0 = copo, 1 = caixa). Devolve pose(q, quadro), com quadro fracionário. */
export function braco(p, classes) {
  const { COR, THREE } = p, elo = (pai, geo, cor, pos = [0, 0, 0]) => { const m = new THREE.Mesh(geo, p.material(cor)); m.position.set(...pos); pai.add(m); return m; }, no = (pai, x = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); pai.add(g); return g; };
  const tubo = (r, c) => { const g = new THREE.CapsuleGeometry(r, c, 6, 16); g.rotateZ(Math.PI / 2); return g; };
  const base = p.adicionar(new THREE.Group()); elo(base, new THREE.CylinderGeometry(0.05, 0.05, 0.2, 32), COR.apagado, [0, 0, 0.1]).rotation.x = Math.PI / 2;
  const ombro = no(base, 0, 0.25), cotovelo = no(ombro, L1), punho = no(cotovelo, L2), mao = no(punho, 0.08);
  elo(ombro, tubo(0.025, L1), COR.claro, [L1 / 2, 0, 0]); elo(cotovelo, tubo(0.02, L2), COR.claro, [L2 / 2, 0, 0]); elo(punho, tubo(0.015, 0.06), COR.apagado, [0.035, 0, 0]); elo(mao, new THREE.BoxGeometry(0.02, 0.1, 0.03), COR.apagado);
  const dedos = [1, -1].map((s) => elo(mao, new THREE.BoxGeometry(0.05, 0.008, 0.018), COR.amarelo, [0.035, 0.004 * s, 0]));
  const pecas = classes.map((c) => {
    const g = p.adicionar(new THREE.Group()); if (c) { elo(g, new THREE.BoxGeometry(0.052, 0.032, 0.04), COR.laranja); return g; }
    elo(g, new THREE.CylinderGeometry(0.018, 0.018, 0.06, 32), COR.turquesa).rotation.x = Math.PI / 2; elo(g, new THREE.CylinderGeometry(0.012, 0.012, 0.001, 24), COR.fundo, [0, 0, 0.0302]).rotation.x = Math.PI / 2; return g;
  });
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  return { mao, pecas, pose(q, quadro) {
    const passos = q.length / N, f = Math.min(passos - 1, quadro), k = Math.min(passos - 2, Math.floor(f)), s = Math.min(1, f - k), v = (i) => q[N * k + i] + s * (q[N * (k + 1) + i] - q[N * k + i]);
    base.rotation.z = v(0); ombro.rotation.y = v(1); cotovelo.rotation.y = v(2); punho.rotation.y = v(3); mao.rotation.x = v(4); dedos[0].position.y = 0.004 + v(5); dedos[1].position.y = -0.004 - v(6);
    pecas.forEach((g, i) => { const o = 7 + 7 * i, de = (n, r) => r.set(q[N * n + o + 4], q[N * n + o + 5], q[N * n + o + 6], q[N * n + o + 3]); g.position.set(v(o), v(o + 1), v(o + 2)); g.quaternion.copy(de(k, qa)).slerp(de(k + 1, qb), s); });
  } };
}
/** Quadro com uma foto de 64 x 64, de pé, virado para quem olha. */
export function painel(p, lado, [x, y, z], olhar) {
  const { THREE } = p, px = new Uint8Array(4 * 4096).fill(255), tela = new THREE.DataTexture(px, 64, 64); tela.colorSpace = THREE.SRGBColorSpace; tela.magFilter = THREE.NearestFilter; p.limpezas.push(() => tela.dispose());
  const g = p.adicionar(new THREE.Group()); g.position.set(x, y, z); g.up.set(0, 0, 1); g.lookAt(...olhar); g.add(new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), new THREE.MeshBasicMaterial({ map: tela })));
  return { grupo: g, pintar(foto) { for (let l = 0; l < 64; l++) for (let c = 0; c < 64; c++) { const i = 4 * ((63 - l) * 64 + c); px[i] = px[i + 1] = px[i + 2] = foto[64 * l + c]; } tela.needsUpdate = true; } };
}
