import { br } from '../palco.js';
import { CANTOS, LARGURA, projetar, raio } from './_comum.js';

export const descricao = 'Uma câmera olha para um cubo. Raios saem do centro óptico, atravessam o plano da imagem e tocam os cantos do cubo. Um segundo cubo, duas vezes maior e duas vezes mais longe, pode cair exatamente na mesma imagem.';
export const dica = 'O cubo laranja tem o dobro do tamanho e está ao dobro da distância: na imagem, um cobre o outro. Afaste os dois e veja a foto encolher na mesma proporção.';
export const opcoes = { camera: [0.1, -3.2, 1.35], alvo: [1.3, 0, -0.08] };
export const estatica = true;

const LADO = 0.3, X0 = 0.1, Y0 = 0.05, PLANO = 0.6; // metros; PLANO é onde a imagem é desenhada
const VOLTA = [0, 1, 2, 3, 0, 4, 5, 1, 5, 6, 2, 6, 7, 3, 7, 4]; // percorre as 12 arestas

export const cubo = (z, escala) => [z, z + LADO].flatMap((Z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [X0 + (a * LADO) / 2, Y0 + (b * LADO) / 2, Z].map((v) => v * escala)));

export default function (p) {
  const { COR, THREE } = p, cena = ([X, Y, Z]) => [Z, -X, -Y]; // câmera olha para +x da cena
  const noPlano = ([u, v], f) => cena(raio(u, v, f).map((q) => q * PLANO));
  const corpo = p.caixote(0.16, 0.14, 0.1, COR.apagado); corpo.position.x = -0.09;
  p.bola(0.018, COR.amarelo); p.rotulo('centro óptico', [-0.05, 0, 0.17], COR.amarelo);
  p.seta([0, 0, 0], [3.1, 0, 0], COR.risco, 0.006); p.rotulo('Z', [3.18, 0, 0], COR.apagado);

  const moldura = p.linha([], COR.claro, 2.5), quinas = [0, 1, 2, 3].map(() => p.linha([], COR.risco, 1.2)), nome = p.rotulo('imagem', [0, 0, 0], COR.claro);
  const real = p.linha([], COR.turquesa, 3), gigante = p.linha([], COR.laranja, 2.5), foto = p.linha([], COR.turquesa, 2.5), fotoGigante = p.linha([], COR.laranja, 5);
  const raios = [0, 1, 2, 3].map(() => p.linha([], COR.amarelo, 1.2)), nReal = p.rotulo('30 cm', [0, 0, 0], COR.turquesa), nGigante = p.rotulo('60 cm', [0, 0, 0], COR.laranja);
  const vidro = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: COR.claro, transparent: true, opacity: 0.08, depthWrite: false, side: 2 })));
  vidro.rotation.set(Math.PI / 2, Math.PI / 2, 0); vidro.position.x = PLANO;

  let comGigante = true;
  const dist = p.faixa('Distância do cubo', { min: 0.8, max: 1.4, passo: 0.05, valor: 1, unidade: 'm', aoMudar: atualizar });
  const foco = p.faixa('Distância focal f', { min: 400, max: 900, passo: 10, valor: 600, unidade: 'px', aoMudar: atualizar });
  const botao = p.botao('Tirar o gigante', () => { comGigante = !comGigante; botao.textContent = comGigante ? 'Tirar o gigante' : 'Pôr o gigante atrás'; atualizar(); }, { destaque: true });
  const lf = p.leitura('Face da frente na imagem'), lc = p.leitura('Centro da face'), la = p.leitura('Campo de visão');

  function atualizar() {
    const f = foco.valor, z = dist.valor, um = cubo(z, 1), dois = cubo(z, 2), imagem = (c) => VOLTA.map((i) => noPlano(projetar(c[i], f), f));
    const borda = CANTOS.map((c) => noPlano(c, f));
    moldura.pontos(borda); quinas.forEach((l, i) => l.pontos([[0, 0, 0], borda[i]])); nome.position.set(PLANO, borda[0][1], borda[0][2] + 0.07);
    vidro.scale.set((LARGURA / f) * PLANO, (480 / f) * PLANO, 1);
    real.pontos(VOLTA.map((i) => cena(um[i]))); foto.pontos(imagem(um)); nReal.position.set(...cena([X0, Y0 - LADO / 2 - 0.08, z + LADO / 2]));
    gigante.pontos(comGigante ? VOLTA.map((i) => cena(dois[i])) : []); fotoGigante.pontos(comGigante ? imagem(dois) : []);
    nGigante.visible = comGigante; nGigante.position.set(...cena([2 * X0, 2 * Y0 - LADO - 0.1, 2 * z + LADO]));
    raios.forEach((l, i) => l.pontos([[0, 0, 0], cena((comGigante ? dois : um)[i])]));
    const [u, v] = projetar([X0, Y0, z], f);
    lf(`${br((f * LADO) / z, 0)} px`); lc(`(${br(u, 0)}, ${br(v, 0)})`); la(`${br((2 * Math.atan(LARGURA / 2 / f) * 180) / Math.PI, 0)}°`);
    p.desenhar();
  }
  atualizar();
}
