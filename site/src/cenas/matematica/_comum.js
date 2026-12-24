// Ajudas que se repetem nas cenas da Parte 1.

/** Pontos de uma curva: amostrar(0, 1, 50, (t) => [x, y, z]). */
export const amostrar = (de, ate, n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(de + ((ate - de) * i) / n));

/** Chapa translúcida: não esconde o que está atrás dela. */
export const vidro = (opacity = 0.35) => ({ transparent: true, opacity, depthWrite: false, side: 2 });

export const rad = (graus) => (graus * Math.PI) / 180;
export const graus = (r) => (r * 180) / Math.PI;

/** Barras de histograma em pé sobre o eixo x: .mostrar([[x, altura, cor], ...], largura). */
export function barras(p, maximo) {
  const { THREE } = p, M = new THREE.Matrix4(), c = new THREE.Color();
  const malha = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.3, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), maximo));
  malha.frustumCulled = false; malha.count = 0;
  malha.mostrar = (lista, largura) => {
    malha.count = Math.min(maximo, lista.length);
    for (let i = 0; i < malha.count; i++) {
      const [x, h, cor] = lista[i], alto = Math.max(0.004, h);
      malha.setMatrixAt(i, M.makeScale(largura, 1, alto).setPosition(x, 0, alto / 2)); malha.setColorAt(i, c.setHex(cor));
    }
    malha.instanceMatrix.needsUpdate = true; if (malha.instanceColor) malha.instanceColor.needsUpdate = true;
  };
  return malha;
}

/** Área pintada entre duas alturas, em cena plana: .mostrar([[x, base, topo], ...]). */
export function pintura(p, cor, { opacidade = 0.35, y = 0.2, maximo = 400 } = {}) {
  const { THREE } = p, g = new THREE.BufferGeometry(), v = new Float32Array(maximo * 18);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  const malha = p.adicionar(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: cor, ...vidro(opacidade) })));
  malha.frustumCulled = false; malha.position.y = y;
  malha.mostrar = (tiras) => {
    const n = Math.min(maximo, tiras.length - 1);
    for (let i = 0; i < n; i++) {
      const [a, b, c] = tiras[i], [d, e, f] = tiras[i + 1];
      v.set([a, 0, b, d, 0, e, d, 0, f, a, 0, b, d, 0, f, a, 0, c], i * 18);
    }
    g.setDrawRange(0, Math.max(0, n) * 6); g.attributes.position.needsUpdate = true;
  };
  return malha;
}

/** Robô visto de cima em cena plana (x para a direita, z para cima). Gire com .rumo(radianos). */
export function roboDeCima(p, cor, raio = 0.5) {
  const g = p.adicionar(new p.THREE.Group());
  const roda = (z) => { const r = p.caixote(raio * 0.7, 0.1, raio * 0.22, p.COR.apagado); r.position.z = z; return r; };
  const seta = p.seta([0, -0.2, 0], [raio * 1.9, -0.2, 0], p.COR.claro, raio * 0.08);
  g.add(p.roda(raio, 0.1, cor), roda(raio * 0.95), roda(-raio * 0.95), seta);
  g.rumo = (a) => { g.rotation.y = -a; };
  return g;
}

/** Leva um deslizante do começo ao fim uma vez. Chame .parar() no aoMudar, para o leitor assumir. */
export function varrer(p, ate, ritmo = 1) {
  let faixa, t = 0, anda = true;
  const v = { parar: () => { anda = false; }, voltar: () => { t = 0; anda = true; }, em: (f) => { faixa = f; p.inicio(() => { v.voltar(); faixa.definir(0); }); return f; } };
  p.quadro((_, dt) => { if (anda) { t = Math.min(ate, t + dt * ritmo); faixa.definir(t); anda = t < ate; } });
  return v;
}
