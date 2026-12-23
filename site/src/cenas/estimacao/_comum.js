// Ajuda comum das cenas das Partes 6, 7 e 8.

/** Sorteio com semente (mulberry32): a cena repete a mesma história ao recomeçar. */
export function sorteador(semente) {
  let s = semente >>> 0;
  const uniforme = (a = 0, b = 1) => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return a + ((b - a) * ((t ^ (t >>> 14)) >>> 0)) / 4294967296;
  };
  const normal = (media = 0, desvio = 1) => media + desvio * Math.sqrt(-2 * Math.log(1 - uniforme())) * Math.cos(2 * Math.PI * uniforme());
  return { uniforme, normal, inteiro: (n) => Math.floor(uniforme(0, n)) };
}

export const rms = (lista) => Math.sqrt(lista.reduce((s, v) => s + v * v, 0) / Math.max(1, lista.length));
export const graus = (rad) => (rad * 180) / Math.PI;
export const rad = (g) => (g * Math.PI) / 180;

/** Superfície z(x, y) em uma grade nx × ny. `atualizar(fn)` recebe fn(i, j) => [altura, tom], com tom de 0 (frio) a 1 (quente). */
export function superficie(p, { nx, ny, x: [xa, xb], y: [ya, yb], extra = {} }) {
  const { THREE, COR } = p;
  const geometria = new THREE.PlaneGeometry(1, 1, nx - 1, ny - 1);
  const cores = new THREE.BufferAttribute(new Float32Array(nx * ny * 3), 3);
  geometria.setAttribute('color', cores);
  const malha = p.adicionar(new THREE.Mesh(geometria, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, ...extra })));
  malha.frustumCulled = false;
  const pos = geometria.attributes.position, frio = new THREE.Color(0x1d4a55), meio = new THREE.Color(COR.turquesa), quente = new THREE.Color(COR.laranja), c = new THREE.Color();
  malha.atualizar = (fn) => {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const [z, tom] = fn(i, ny - 1 - j), k = j * nx + i, t = Math.min(1, Math.max(0, tom));
      // As linhas da PlaneGeometry descem em y; fn recebe j crescendo com y, que é o que a cena espera.
      pos.setXYZ(k, xa + ((xb - xa) * i) / (nx - 1), yb + ((ya - yb) * j) / (ny - 1), z);
      if (t < 0.5) c.lerpColors(frio, meio, t * 2); else c.lerpColors(meio, quente, t * 2 - 1);
      cores.setXYZ(k, c.r, c.g, c.b);
    }
    pos.needsUpdate = cores.needsUpdate = true;
    geometria.computeVertexNormals();
  };
  return malha;
}

/**
 * Gráfico em pé, no plano y = const. Devolve ponto(t, v) para posicionar coisas na cena.
 * origem é o canto de baixo à esquerda.
 */
export function grafico(p, { origem: [ox, oy, oz], largura, altura, t: [ta, tb], v: [va, vb], titulo, marcas = [], unidade = '' }) {
  const ponto = (t, v) => [ox + (largura * (t - ta)) / (tb - ta), oy, oz + (altura * (Math.min(vb, Math.max(va, v)) - va)) / (vb - va)];
  const { COR } = p;
  p.linha([ponto(ta, va), ponto(ta, vb)], COR.apagado, 1.5);
  for (const m of marcas) {
    p.linha([ponto(ta, m), ponto(tb, m)], COR.risco, 1);
    const r = p.rotulo(`${m.toLocaleString('pt-BR').replace('-', '−')}${unidade}`, ponto(ta, m), COR.apagado);
    r.center.set(1.1, 0.5);
  }
  if (titulo) p.rotulo(titulo, [ox + largura / 2, oy, oz + altura * 1.1], COR.claro);
  return ponto;
}
