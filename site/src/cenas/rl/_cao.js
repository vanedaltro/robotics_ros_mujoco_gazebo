// O quadrúpede do cao.py: tronco e quatro pernas (quadril, coxa, joelho). Pernas na ordem FE, FD, TE, TD.
export const ELO = 0.2, PE = 0.02, NOMES = ['frente esq.', 'frente dir.', 'trás esq.', 'trás dir.'], QUADRIS = [[0.19, 0.08], [0.19, -0.08], [-0.19, 0.08], [-0.19, -0.08]];

/** Ângulos da coxa e do joelho que põem o centro do pé em (x, z), medido a partir do quadril. */
export function dobrar(x, z) {
  const d2 = Math.min((2 * ELO - 1e-4) ** 2, x * x + z * z), joelho = -Math.acos(d2 / (2 * ELO * ELO) - 1);
  return [Math.atan2(-x, -z) - joelho / 2, joelho];
}
/** Desenha o robô. pose(posição, quatérnio [w, x, y, z], 12 ângulos); pintar(contatos) acende os pés no chão. */
export function desenharCao(p, cor) {
  const { THREE, COR } = p, corpo = p.adicionar(new THREE.Group()), por = (pai, malha, x, y, z) => { pai.add(malha); malha.position.set(x, y, z); return malha; }, grupo = (pai, x, y, z) => por(pai, new THREE.Group(), x, y, z);
  por(corpo, p.caixote(0.38, 0.14, 0.1, COR.claro), 0, 0, 0); por(corpo, p.caixote(0.08, 0.09, 0.07, cor), 0.22, 0, 0.03);
  const pernas = QUADRIS.map(([x, y]) => {
    const q = grupo(corpo, x, y, 0), c = grupo(q, 0, Math.sign(y) * 0.06, 0), j = grupo(c, 0, 0, -ELO); por(q, p.caixote(0.08, 0.07, 0.08, cor), 0, 0, 0); por(c, p.caixote(0.04, 0.035, ELO, 0x9fb0b6), 0, 0, -ELO / 2); por(j, p.caixote(0.024, 0.024, ELO, 0x9fb0b6), 0, 0, -ELO / 2);
    return { q, c, j, pe: por(j, p.bola(0.026, COR.laranja), 0, 0, -ELO) };
  });
  return {
    corpo,
    pose([x, y, z], [w, a, b, c], juntas) { corpo.position.set(x, y, z); corpo.quaternion.set(a, b, c, w); pernas.forEach((n, i) => { n.q.rotation.x = juntas[3 * i]; n.c.rotation.y = juntas[3 * i + 1]; n.j.rotation.y = juntas[3 * i + 2]; }); },
    pintar(chao) { pernas.forEach((n, i) => n.pe.material.color.setHex(chao[i] ? COR.laranja : COR.azul)); },
  };
}
/** Quatro faixas de contato, uma por pata: barra cheia é pé no chão. contato(pata, k) diz se toca no quadro k de n. */
export function faixas(p, { em: [x, y, z], largura, n, contato, passo = 0.14 }) {
  const { THREE, COR } = p, malha = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.01, 0.08), new THREE.MeshBasicMaterial({ color: COR.laranja }), 4 * n)), M = new THREE.Matrix4(); malha.frustumCulled = false;
  NOMES.forEach((nome, i) => p.rotulo(nome, [x - 0.24, y, z - passo * i], COR.claro));
  const cursor = p.linha([[x, y - 0.02, z + 0.06], [x, y - 0.02, z - 3 * passo - 0.06]], COR.claro, 2);
  return {
    refazer(c = contato) { let m = 0; for (let i = 0; i < 4; i++) for (let k = 0; k < n; k++) if (c(i, k)) malha.setMatrixAt(m++, M.makeScale(largura / n, 1, 1).setPosition(x + ((k + 0.5) * largura) / n, y, z - passo * i)); malha.count = m; malha.instanceMatrix.needsUpdate = true; },
    marcar(f) { cursor.position.x = f * largura; },
  };
}
