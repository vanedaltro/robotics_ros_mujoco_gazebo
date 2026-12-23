import { br, limitar } from '../palco.js';
import { amostrar, vidro } from './_comum.js';

export const descricao = 'Uma esfera de raio 1 passa por uma matriz em três etapas: gira, estica em cada eixo e gira de novo. Sai um elipsoide, e os semieixos são os valores singulares.';
export const dica = 'Leve a etapa de 0 a 3 devagar. Depois achate a direção fraca e veja o ruído crescer na hora de inverter.';
export const opcoes = { camera: [2.6, -4.1, 3.5], alvo: [0, 0, 0] };
export const estatica = true;

const ETAPAS = ['Esfera de raio 1', 'Girou (Vᵀ)', 'Esticou (Σ)', 'Girou de novo (U)'];
const INDICE = ['₁', '₂', '₃'];

export default function (p) {
  const { THREE, COR } = p;
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((e, i) => { p.linha([e.map((c) => -1.7 * c), e.map((c) => 1.7 * c)], COR.risco, 1.3); p.rotulo('xyz'[i], e.map((c) => 1.8 * c)); });

  const corpo = p.adicionar(new THREE.Group()); corpo.matrixAutoUpdate = false;
  corpo.add(p.malha(new THREE.SphereGeometry(1, 48, 32), COR.turquesa, vidro(0.35)));
  for (const z of [-0.7, -0.35, 0, 0.35, 0.7]) corpo.add(p.linha(amostrar(0, 2 * Math.PI, 64, (a) => [Math.sqrt(1 - z * z) * Math.cos(a), Math.sqrt(1 - z * z) * Math.sin(a), z]), COR.claro, z ? 1 : 2));
  for (const b of [0, 1, 2, 3]) corpo.add(p.linha(amostrar(0, 2 * Math.PI, 64, (a) => [Math.cos(a) * Math.cos((b * Math.PI) / 4), Math.cos(a) * Math.sin((b * Math.PI) / 4), Math.sin(a)]), COR.claro, 1));

  // V e U são rotações quaisquer; os esticamentos 1,6 e 0,55 são os da figura do capítulo.
  const giro = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
  const V = giro(0.5, -0.5, 0.7), Vt = V.clone().invert(), U = giro(-0.25, -0.35, 0.15), nada = new THREE.Quaternion();
  const setas = [COR.laranja, COR.amarelo, COR.azul].map((cor, i) => ({ v: new THREE.Vector3().setComponent(i, 1).applyQuaternion(V), seta: p.seta([0, 0, 0], [1, 0, 0], cor, 0.035), nome: p.rotulo('', [0, 0, 0], cor) }));

  const etapa = p.faixa('Etapa', { min: 0, max: 3, passo: 0.05, valor: 3, casas: 2, aoMudar: atualizar });
  const fraco = p.faixa('Direção fraca (σ₃)', { min: 0.02, max: 1, passo: 0.01, valor: 0.55, aoMudar: atualizar });
  const onde = p.leitura('O que aconteceu'), condicao = p.leitura('Condição σ₁/σ₃'), ruido = p.leitura('Ruído de 0,01 vira, ao inverter');

  const R1 = new THREE.Quaternion(), R2 = new THREE.Quaternion(), S = new THREE.Matrix4(), M = new THREE.Matrix4(), ponta = new THREE.Vector3();
  function atualizar() {
    const e = etapa.valor, parte = (k) => limitar(e - k, 0, 1), sigma = [1.6, 1, fraco.valor];
    R1.slerpQuaternions(nada, Vt, parte(0)); R2.slerpQuaternions(nada, U, parte(2));
    S.makeScale(...sigma.map((s) => 1 + (s - 1) * parte(1)));
    M.makeRotationFromQuaternion(R2).multiply(S).multiply(new THREE.Matrix4().makeRotationFromQuaternion(R1));
    corpo.matrix.copy(M); corpo.matrixWorldNeedsUpdate = true;
    setas.forEach(({ v, seta, nome }, i) => {
      ponta.copy(v).applyMatrix4(M); const n = ponta.length();
      seta.mover([0, 0, 0], ponta.toArray());
      nome.texto(e <= 1 ? `v${INDICE[i]}` : `σ${INDICE[i]} = ${br(n, 2)}`);
      nome.position.copy(ponta).multiplyScalar((n + 0.32) / n);
    });
    onde(ETAPAS[Math.ceil(e - 1e-9)]); condicao(br(sigma[0] / sigma[2], 1)); ruido(br(0.01 / sigma[2], 3));
    p.desenhar();
  }
  atualizar();
}
