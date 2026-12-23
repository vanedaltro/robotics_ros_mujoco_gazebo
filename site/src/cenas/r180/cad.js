import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Posição de cada peça na pose neutra (r180.json), em metros.
const ORIGEM = { head: [0, 0, 0.122], trunk: [0, 0, 0.111], arm_right: [0, -0.042, 0.111], shin_right: [-0.016, -0.052, 0.072], wheel_right: [0, -0.0605, 0.03], arm_left: [0, 0.042, 0.111], shin_left: [-0.016, 0.052, 0.072], wheel_left: [0, 0.0605, 0.03], guide_right: [-0.025, -0.047, 0.097], guide_left: [-0.025, 0.047, 0.097] };

/**
 * Carrega o CAD do R180. Devolve { robo, corpo, rodas, pecas }.
 * `robo` anda no piso, `corpo` gira em torno do eixo das rodas e cada roda gira no próprio eixo.
 */
export async function carregarR180(p) {
  const { THREE, COR } = p;
  const { scene } = await new GLTFLoader().loadAsync(`${p.base}/modelos/r180.glb`);
  const cor = (nome) => (nome.startsWith('wheel') ? 0x39464d : nome.startsWith('head') ? COR.turquesa : nome.startsWith('trunk') ? COR.claro : COR.laranja);
  const robo = new THREE.Group(), corpo = new THREE.Group(), pecas = {}, rodas = [];
  corpo.position.z = 0.03;
  robo.add(corpo);
  for (const [nome, o] of Object.entries(ORIGEM)) {
    const peca = scene.getObjectByName(nome);
    peca.traverse((o3) => { if (o3.isMesh) o3.material = p.material(cor(nome), { flatShading: true, roughness: 0.6 }); });
    peca.position.set(o[0], o[1], nome.startsWith('wheel') ? o[2] : o[2] - 0.03);
    (nome.startsWith('wheel') ? robo : corpo).add(peca);
    if (nome.startsWith('wheel')) rodas.push(peca);
    pecas[nome] = peca;
  }
  p.adicionar(robo);
  return { robo, corpo, rodas, pecas };
}
