import { br } from '../palco.js';
import { radianos } from './_comum.js';

export const descricao = 'Um aviãozinho preso em três anéis, um para cada ângulo de Euler. Com o nariz a 90 graus, o anel de guinada e o de rolagem giram em torno da mesma reta.';
export const dica = 'Leve a arfagem a 90° e mexa na rolagem e na guinada: as duas fazem o avião girar em torno da mesma reta, em sentidos opostos. As taxas são as que a conta de Euler pede para um giro de 0,1 rad/s no z do corpo.';
export const opcoes = { proporcao: 1.25, camera: [3.7, -4.3, 2.5], alvo: [0, 0, 0.05] };
export const estatica = true;

/** Taxas de rolagem e guinada para um giro de 0,1 rad/s no z do corpo. */
export const taxasDeEuler = (fi, teta) => [0.1 * Math.cos(fi) * Math.tan(teta), (0.1 * Math.cos(fi)) / Math.cos(teta)];

export default function (p) {
  const { COR, THREE } = p;
  const anel = (raio, cor) => new THREE.Mesh(new THREE.TorusGeometry(raio, 0.035, 16, 96), p.material(cor));
  const eixo = (de, ate, cor) => p.seta(de, ate, cor, 0.02);
  // Guinada leva a arfagem, que leva a rolagem: um grupo dentro do outro, como nos anéis de verdade.
  const guinada = p.adicionar(new THREE.Group()), arfagem = new THREE.Group(), rolagem = new THREE.Group();
  guinada.add(arfagem); arfagem.add(rolagem);
  const externo = anel(1.45, COR.azul), meio = anel(1.2, COR.turquesa);
  externo.rotation.y = Math.PI / 2;
  guinada.add(externo, eixo([0, -1.45, 0], [0, 1.45, 0], COR.turquesa));
  arfagem.add(meio, eixo([-1.2, 0, 0], [1.75, 0, 0], COR.laranja));
  eixo([0, 0, -1.75], [0, 0, 1.75], COR.azul);

  const peca = (geometria, cor, ...pos) => { const m = new THREE.Mesh(geometria, p.material(cor)); m.position.set(...pos); rolagem.add(m); return m; };
  peca(new THREE.CapsuleGeometry(0.13, 1.0, 8, 24), COR.claro, 0, 0, 0).rotation.z = Math.PI / 2;
  peca(new THREE.BoxGeometry(0.34, 1.5, 0.04), COR.claro, 0.05, 0, 0);
  peca(new THREE.BoxGeometry(0.2, 0.55, 0.04), COR.claro, -0.5, 0, 0);
  peca(new THREE.BoxGeometry(0.24, 0.04, 0.34), COR.laranja, -0.5, 0, 0.2);
  p.rotulo('guinada', [0, 0, 1.95], COR.azul);
  const nomeRolagem = p.rotulo('rolagem', [0, 0, 0], COR.laranja), nomeArfagem = p.rotulo('arfagem', [0, 0, 0], COR.turquesa);

  const [fi, teta, psi] = [['Rolagem φ', 180, 0], ['Arfagem θ', 90, 30], ['Guinada ψ', 180, 0]].map(([nome, max, valor]) => p.faixa(nome, { min: max === 90 ? 0 : -max, max, passo: 1, valor, unidade: '°', aoMudar: atualizar }));
  const taxas = p.leitura('Taxas de φ e de ψ'), quaternio = p.leitura('Quatérnio (x; y; z; w)');

  function atualizar() {
    guinada.rotation.z = radianos(psi.valor); arfagem.rotation.y = radianos(teta.valor); rolagem.rotation.x = radianos(fi.valor);
    guinada.updateMatrixWorld(true);
    nomeRolagem.position.copy(arfagem.localToWorld(new THREE.Vector3(1.95, 0, 0)));
    nomeArfagem.position.copy(guinada.localToWorld(new THREE.Vector3(0, 1.7, 0)));
    const travou = teta.valor === 90, [r, g] = taxasDeEuler(radianos(fi.valor), radianos(teta.valor));
    taxas(travou ? 'divisão por zero' : `${br(r, 2)} e ${br(g, 2)} rad/s`);
    externo.material.color.set(travou ? COR.vermelho : COR.azul);
    const q = rolagem.getWorldQuaternion(new THREE.Quaternion());
    quaternio(`(${q.toArray().map((v) => br(v, 2)).join('; ')})`);
    p.desenhar();
  }
  atualizar();
}
