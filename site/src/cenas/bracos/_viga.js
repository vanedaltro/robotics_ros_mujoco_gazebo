// Peça que dobra, colorida pela tensão. Usada nas cenas de resistência dos materiais.

/** Cor de 0 (nada) a 1 (no limite): azul-escuro, turquesa, laranja; acima de 1, vermelho. */
export function corDaTensao(p) {
  const { THREE, COR } = p, frio = new THREE.Color(0x24505c), meio = new THREE.Color(COR.turquesa), quente = new THREE.Color(COR.laranja), fim = new THREE.Color(COR.vermelho), c = new THREE.Color();
  return (t) => (t > 1 ? c.copy(fim) : t < 0.5 ? c.lerpColors(frio, meio, t * 2) : c.lerpColors(meio, quente, t * 2 - 1));
}

/**
 * Bloco com cor por vértice. Ele nasce como cubo unitário, com s de 0 a 1 em x e u, v de −1 a 1 em y e z.
 * peca.formar((s, u, v) => ({ em: [x, y, z], tom })) põe cada vértice no lugar.
 */
export function peca(p, cortes = 60) {
  const { THREE } = p, g = new THREE.BoxGeometry(1, 2, 2, cortes, 2, 10), pos = g.attributes.position, base = pos.array.slice(), cor = corDaTensao(p);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
  const m = p.adicionar(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }))); m.frustumCulled = false;
  m.formar = (fn) => {
    for (let i = 0; i < pos.count; i++) {
      const { em, tom } = fn(base[3 * i] + 0.5, base[3 * i + 1], base[3 * i + 2]), c = cor(tom);
      pos.setXYZ(i, ...em); g.attributes.color.setXYZ(i, c.r, c.g, c.b);
    }
    pos.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

/** Parede onde a viga fica presa, com a face em x = x0. */
export function parede(p, x0, largura = 0.9, altura = 1.1) { const m = p.caixote(0.16, largura, altura, p.COR.risco); m.position.x = x0 - 0.08; return m; }
