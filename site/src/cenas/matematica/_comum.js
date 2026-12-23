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
