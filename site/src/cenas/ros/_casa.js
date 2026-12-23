// A casa dos capítulos 6.9 e 9.3, vista de cima: x para a direita, y para cima (no eixo z da cena).
import { PAREDES } from '../estimacao/_particulas.js';
export { PAREDES };
export const desenharCasa = (p) => PAREDES.forEach(([a, b, c, d]) => p.linha([[a, 0, b], [c, 0, d]], p.COR.claro, 3));
export function robo(p, cor, raio = 0.2) {
  const { THREE } = p, g = p.adicionar(new THREE.Group()), m = new THREE.Mesh(new THREE.CircleGeometry(raio, 28), new THREE.MeshBasicMaterial({ color: cor, side: 2 })), n = new THREE.Mesh(new THREE.PlaneGeometry(raio, 0.06), new THREE.MeshBasicMaterial({ color: p.COR.fundo, side: 2 }));
  m.rotation.x = n.rotation.x = Math.PI / 2; n.position.set(raio / 2, -0.02, 0); g.add(m, n);
  g.por = (x, y, t, alto = -0.3) => { g.position.set(x, alto, y); g.rotation.y = -t; };
  return g;
}
