import { br } from '../palco.js';
import { amostrar, graus, rad, vidro } from './_comum.js';

export const descricao = 'Um terreno em forma de tigela com o mapa dele embaixo. No mapa ficam o gradiente e a direção que você escolhe; sobre o terreno, o plano tangente e o passo inclinado.';
export const dica = 'Gire a direção até as duas setas do mapa coincidirem: é a subida mais forte. A 90° dali você anda na curva de nível.';
export const opcoes = { camera: [5.6, -8.4, 5.4], alvo: [0, 0, 0.1] };
export const estatica = true;

const RAIO = 3, MAPA = -1.5;
const h = (x, y) => (x * x + y * y) / 4;

export default function (p) {
  const { THREE, COR } = p;
  const forma = new THREE.RingGeometry(0.001, RAIO, 64, 20), pos = forma.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, h(pos.getX(i), pos.getY(i)));
  forma.computeVertexNormals();
  p.adicionar(new THREE.Mesh(forma, p.material(0x2a6f73, vidro(0.5))));
  const mapa = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(RAIO, 64), new THREE.MeshBasicMaterial({ color: COR.chao }))); mapa.position.z = MAPA - 0.02;
  for (const nivel of [0.25, 0.75, 1.25, 1.75, 2.25]) {
    const volta = (z) => amostrar(0, 2 * Math.PI, 72, (a) => [2 * Math.sqrt(nivel) * Math.cos(a), 2 * Math.sqrt(nivel) * Math.sin(a), z]);
    p.linha(volta(nivel), COR.apagado, 1.3); p.linha(volta(MAPA), COR.risco, 1.3);
  }
  p.rotulo('mapa, visto de cima', [0, -3.5, MAPA]);

  const robo = p.bola(0.1, COR.claro), prumo = p.linha([], COR.claro, 1.5, { tracejada: true });
  const plano = p.malha(new THREE.PlaneGeometry(2, 2), COR.amarelo, vidro(0.3));
  const grad = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.06), rumo = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.04), passo = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.045);
  const nome = p.rotulo('gradiente', [0, 0, 0], COR.turquesa);

  const x = p.faixa('x', { min: -2, max: 2, passo: 0.1, valor: 2, unidade: 'm', aoMudar: atualizar });
  const y = p.faixa('y', { min: -2, max: 2, passo: 0.1, valor: 1, unidade: 'm', aoMudar: atualizar });
  const direcao = p.faixa('Direção do passo', { min: 0, max: 360, passo: 1, valor: 90, unidade: '°', aoMudar: atualizar });
  const gradiente = p.leitura('Gradiente'), inclinacao = p.leitura('Inclinação nesta direção'), maxima = p.leitura('A mais íngreme');

  const normal = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
  function atualizar() {
    const X = x.valor, Y = y.valor, H = h(X, Y), g = [X / 2, Y / 2], d = [Math.cos(rad(direcao.valor)), Math.sin(rad(direcao.valor))];
    const sobe = g[0] * d[0] + g[1] * d[1], tamanho = Math.hypot(...g), base = [X, Y, MAPA + 0.05];
    robo.position.set(X, Y, H); prumo.pontos([[X, Y, H], base]);
    plano.position.set(X, Y, H); plano.quaternion.setFromUnitVectors(z, normal.set(-g[0], -g[1], 1).normalize());
    grad.mover(base, [X + g[0], Y + g[1], base[2]]);
    nome.visible = tamanho > 0; nome.position.set(X + g[0] * 1.2, Y + g[1] * 1.2 - 0.25, MAPA);
    rumo.mover(base, [X + d[0], Y + d[1], base[2]]);
    passo.mover([X, Y, H], [X + d[0], Y + d[1], H + sobe]);
    gradiente(`(${br(g[0], 2)}; ${br(g[1], 2)})`); inclinacao(`${br(sobe, 3)} m por m`);
    maxima(tamanho > 0 ? `${br(tamanho, 3)} a ${br((graus(Math.atan2(g[1], g[0])) + 360) % 360, 1)}°` : 'nenhuma: aqui é plano');
    p.desenhar();
  }
  atualizar();
}
