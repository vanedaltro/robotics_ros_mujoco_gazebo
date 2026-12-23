import { br } from '../palco.js';
import { vidro } from './_comum.js';

export const descricao = 'Uma carga de base quadrada e topo inclinado, preenchida por colunas. Quanto mais colunas, mais perto a soma dos volumes chega de 2 metros cúbicos.';
export const dica = 'Dobre as divisões e a falta cai pela metade. Depois meça a altura no meio de cada coluna: neste topo plano, a sobra compensa a falta.';
export const opcoes = { camera: [-3.1, -5.2, 4.1], alvo: [0.5, 0.5, 1.15] };
export const estatica = true;

const MAX = 24;
const altura = (x, y) => 1 + x + y;

export default function (p) {
  const { THREE, COR } = p;
  p.piso(6, 24);
  const bloco = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5); // cresce a partir do canto
  const colunas = p.adicionar(new THREE.InstancedMesh(bloco, p.material(COR.turquesa), MAX * MAX));
  colunas.frustumCulled = false;

  const cantos = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => [x, y, altura(x, y)]);
  const topo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(cantos.flat(), 3));
  topo.setIndex([0, 1, 2, 0, 2, 3]); topo.computeVertexNormals();
  p.adicionar(new THREE.Mesh(topo, p.material(COR.laranja, vidro(0.4))));
  p.linha([...cantos, cantos[0]], COR.laranja, 3);
  for (const [x, y, z] of cantos) p.linha([[x, y, 0], [x, y, z]], COR.laranja, 1.5);
  p.rotulo('1 m', [-0.12, -0.12, 1]); p.rotulo('3 m', [1.05, 1.05, 3.2]); p.rotulo('x', [1.2, -0.1, 0]); p.rotulo('y', [-0.1, 1.2, 0]);

  let desloca = 0;
  const n = p.faixa('Divisões por lado (n)', { min: 1, max: MAX, passo: 1, valor: 4, aoMudar: atualizar });
  p.botao('Medir no meio da coluna', (b) => {
    desloca = desloca ? 0 : 0.5;
    b.textContent = desloca ? 'Medir no canto da coluna' : 'Medir no meio da coluna';
    atualizar();
  });
  const quantas = p.leitura('Colunas'), volume = p.leitura('Soma dos volumes'), falta = p.leitura('Falta para 2 m³');

  const m = new THREE.Matrix4();
  function atualizar() {
    const N = n.valor, d = 1 / N;
    let soma = 0;
    for (let i = 0; i < N * N; i++) {
      const a = i % N, b = Math.floor(i / N), h = altura((a + desloca) * d, (b + desloca) * d);
      m.makeScale(d * 0.94, d * 0.94, h).setPosition(a * d, b * d, 0);
      colunas.setMatrixAt(i, m); soma += h * d * d;
    }
    colunas.count = N * N; colunas.instanceMatrix.needsUpdate = true;
    quantas(String(N * N)); volume(`${br(soma, 4)} m³`); falta(`${br(2 - soma, 4)} m³`);
    p.desenhar();
  }
  atualizar();
}
