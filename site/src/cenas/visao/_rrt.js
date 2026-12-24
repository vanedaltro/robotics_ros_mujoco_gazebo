// O braço de duas juntas do capítulo 11.10 e a árvore que o planeja, com os mesmos números do rrt.py.
export const L = 0.3, RAIO = 0.03, OBSTACULOS = [[0.36, 0.2, 0.07], [-0.02, 0.42, 0.07], [0.1, -0.3, 0.08]], G = Math.PI / 180, MAX = [180 * G, 150 * G];
export const PARTIDA = [-20 * G, 40 * G], META = [95 * G, 50 * G];
export const pontos = ([a, b]) => { const x = L * Math.cos(a), y = L * Math.sin(a); return [[0, 0], [x, y], [x + L * Math.cos(a + b), y + L * Math.sin(a + b)]]; };
export function livre(q) {
  if (Math.abs(q[0]) > MAX[0] || Math.abs(q[1]) > MAX[1]) return false;
  const p = pontos(q);
  return OBSTACULOS.every(([x, y, r]) => [0, 1].every((k) => { const [a, b] = [p[k], p[k + 1]], u = b[0] - a[0], v = b[1] - a[1], s = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (L * L))); return Math.hypot(x - a[0] - s * u, y - a[1] - s * v) >= r + RAIO; }));
}
export function retaLivre(a, b) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / G));
  for (let k = 0; k <= n; k++) if (!livre([a[0] + (k / n) * (b[0] - a[0]), a[1] + (k / n) * (b[1] - a[1])])) return false;
  return true;
}
/** Uma árvore que cresce um sorteio por vez. `tentar()` devolve o que aconteceu; `caminho` aparece quando ela chega. */
export function arvore(passo = 6 * G, mira = 0.1) {
  const nos = [PARTIDA], pai = [-1], a = { nos, pai, caminho: null };
  a.tentar = () => {
    const alvo = Math.random() < mira ? META : MAX.map((m) => m * (2 * Math.random() - 1)); let k = 0, d = Infinity; nos.forEach((n, i) => { const e = Math.hypot(n[0] - alvo[0], n[1] - alvo[1]); if (e < d) { d = e; k = i; } });
    const s = Math.min(1, passo / d), novo = [nos[k][0] + s * (alvo[0] - nos[k][0]), nos[k][1] + s * (alvo[1] - nos[k][1])]; if (d === 0 || !retaLivre(nos[k], novo)) return { alvo, novo, bateu: true };
    nos.push(novo); pai.push(k); if (Math.hypot(novo[0] - META[0], novo[1] - META[1]) < passo && retaLivre(novo, META)) { a.caminho = [META]; for (let i = nos.length - 1; i >= 0; i = pai[i]) a.caminho.unshift(nos[i]); }
    return { alvo, novo, bateu: false };
  };
  return a;
}
export function cortar(caminho, vezes = 200) {
  const c = [...caminho]; for (let n = 0; n < vezes; n++) { const [i, j] = [0, 0].map(() => Math.floor(Math.random() * c.length)).sort((x, y) => x - y); if (j - i > 1 && retaLivre(c[i], c[j])) c.splice(i + 1, j - i - 1); } return c;
}
export const tamanho = (c) => c.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - c[i][0], q[1] - c[i][1]), 0) / G;

/** Dois quadros lado a lado: a mesa vista de cima e o mapa das posturas. */
export function doisMundos(p) {
  const { COR, THREE } = p, E = 2.1, K = 1.3 / MAX[0], mesa = ([x, y], z = 0) => [-1.45 + E * x, z, E * y], mapa = ([a, b], z = 0) => [1.45 + K * a, z, K * b], disco = (r, cor) => { const m = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: cor, side: 2 }))); m.rotation.x = Math.PI / 2; return m; };
  OBSTACULOS.forEach(([x, y, r]) => disco(E * r, COR.apagado).position.set(...mesa([x, y], 0.05)));
  const NX = 120, NY = 100, pix = new Uint8Array(4 * NX * NY), tex = new THREE.DataTexture(pix, NX, NY); tex.colorSpace = THREE.SRGBColorSpace; p.limpezas.push(() => tex.dispose());
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) pix.set(livre([(3 * i - 178.5) * G, (3 * j - 148.5) * G]) ? [20, 34, 40, 255] : [98, 108, 116, 255], 4 * (j * NX + i)); tex.needsUpdate = true;
  const q = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(2 * K * MAX[0], 2 * K * MAX[1]), new THREE.MeshBasicMaterial({ map: tex, side: 2 }))); q.rotation.x = Math.PI / 2; q.position.set(1.45, 0.1, 0);
  p.rotulo('a mesa, de cima', [-1.45, 0, -1.4], COR.claro); p.rotulo('todas as posturas', [1.45, 0, -1.4], COR.claro);
  const braco = (cor, largura) => { const l = p.linha([], cor, largura), j = [0.05, 0.045, 0.035].map((r) => disco(r, cor)); return (postura, y = -0.1) => { l.visible = !!postura; j.forEach((d) => { d.visible = !!postura; }); if (!postura) return; const c = pontos(postura); l.pontos(c.map((x) => mesa(x, y))); j.forEach((d, k) => d.position.set(...mesa(c[k], y - 0.02))); }; };
  return { mesa, mapa, disco, braco };
}
