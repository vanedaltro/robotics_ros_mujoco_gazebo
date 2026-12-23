// Ajuda das cenas de robôs móveis. Todos os robôs andam para +x e têm a esquerda em +y.
export { graus, rad } from '../fisica/_comum.js';

/** Base de duas rodas do capítulo 3.2: raio de 10 cm e bitola de 40 cm. `fantasma` a deixa transparente. */
export function baseDiferencial(p, cor, fantasma = false) {
  const { THREE, COR } = p, extra = fantasma ? { transparent: true, opacity: 0.35 } : {};
  const robo = p.adicionar(new THREE.Group());
  const prato = p.malha(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 40), cor, extra); prato.rotation.x = Math.PI / 2; prato.position.set(0.04, 0, 0.13);
  const nariz = p.malha(new THREE.ConeGeometry(0.05, 0.12, 20), COR.claro, extra); nariz.rotation.z = -Math.PI / 2; nariz.position.set(0.15, 0, 0.19);
  const rodizio = p.malha(new THREE.SphereGeometry(0.035, 20, 14), COR.apagado, extra); rodizio.position.set(0.15, 0, 0.035);
  const rodas = [-0.2, 0.2].map((y) => { // direita, esquerda
    const roda = p.malha(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 40), COR.risco, extra), raio = p.malha(new THREE.BoxGeometry(0.17, 0.045, 0.03), COR.claro, extra);
    roda.add(raio); roda.position.set(0, y, 0.1);
    return roda;
  });
  robo.add(prato, nariz, rodizio, ...rodas);
  return { robo, rodas };
}

/** Câmera que segue (x, y) sem pressa. O quadriculado, com linhas a cada `lado` metros, se repete para o piso nunca acabar. */
export function seguir(p, piso, lado) {
  let cx = 0, cy = 0;
  return (x, y, dt) => {
    // Longe demais é porque a cena recomeçou: pula direto.
    const k = Math.hypot(x - cx, y - cy) > 2 ? 1 : Math.min(1, 3 * dt), dx = (x - cx) * k, dy = (y - cy) * k;
    cx += dx; cy += dy;
    for (const o of [p.camera.position, p.orbita.target]) { o.x += dx; o.y += dy; }
    piso.position.set(Math.round(cx / lado) * lado, Math.round(cy / lado) * lado, 0);
  };
}
