// Placas com um bit ou um byte, vistas de frente, para as cenas de comunicação.

export function placa(p, x, z, l = 0.4, a = 0.4) {
  const { COR, THREE } = p, c = p.adicionar(new THREE.Mesh(new THREE.BoxGeometry(l, 0.05, a), new THREE.MeshBasicMaterial())), r = p.rotulo('', [x, -0.1, z]); c.position.set(x, 0, z); r.element.style.background = 'none'; r.element.style.fontSize = 'clamp(10.5px, 2.75vw, 14px)';
  const apagada = new THREE.Color(COR.risco).multiplyScalar(0.55);
  return {
    mover(nx, nz) { c.position.set(nx, 0, nz); r.position.set(nx, -0.1, nz); }, ver(sim) { c.visible = r.visible = sim; },
    pintar(texto, cor) { r.texto(texto); c.material.color.set(cor ?? apagada); r.element.style.color = cor ? '#10181d' : ''; },
  };
}
export const hex2 = (v) => v.toString(16).toUpperCase().padStart(2, '0');
