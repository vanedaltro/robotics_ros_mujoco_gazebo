export { grafico, repetir, ralear } from '../controle/_comum.js';

/** Braço de dois elos no plano xy do grupo devolvido. braco.postura(a, b) recebe os dois ângulos em radianos. */
export function braco2R(p, cor, l1, l2, { espessura = 0.1, opacidade = 1 } = {}) {
  const { THREE } = p, extra = opacidade < 1 ? { transparent: true, opacity: opacidade, depthWrite: false } : {};
  const elo = (comprimento) => {
    const grupo = new THREE.Group();
    const barra = new THREE.Mesh(new THREE.BoxGeometry(comprimento, espessura, espessura * 0.6), p.material(cor, extra));
    barra.position.x = comprimento / 2;
    const junta = new THREE.Mesh(new THREE.CylinderGeometry(espessura * 0.9, espessura * 0.9, espessura * 0.9, 32), p.material(p.COR.claro, extra));
    junta.rotation.x = Math.PI / 2;
    grupo.add(barra, junta);
    return grupo;
  };
  const braco = new THREE.Group(), primeiro = elo(l1), segundo = elo(l2);
  segundo.position.x = l1;
  primeiro.add(segundo); braco.add(primeiro);
  braco.postura = (a, b) => { primeiro.rotation.z = a; segundo.rotation.z = b; };
  return p.adicionar(braco);
}

export const circulo = (raio, z = 0, n = 96) => Array.from({ length: n + 1 }, (_, i) => [raio * Math.cos((2 * Math.PI * i) / n), raio * Math.sin((2 * Math.PI * i) / n), z]);
export const graus = (rad) => (rad * 180) / Math.PI;
export const radianos = (g) => (g * Math.PI) / 180;
