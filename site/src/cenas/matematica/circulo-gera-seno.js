import { br } from '../palco.js';
import { amostrar, rad } from './_comum.js';

export const descricao = 'Um ponto gira num círculo de raio 1 enquanto o círculo avança, e desenha uma mola. A sombra da mola na parede é o seno; a sombra no chão é o cosseno.';
export const dica = 'De frente é um círculo, de lado é o seno, de cima é o cosseno. É o mesmo ponto nas três vistas.';
export const opcoes = { camera: [-0.6, -8.8, 4.6], alvo: [3, 0, -0.2] };
export const estatica = true;

const POR_VOLTA = 3, FUNDO = 1.7; // avanço por volta e distância das "telas" onde caem as sombras
const passo = (g) => (g / 360) * POR_VOLTA;
// O cosseno positivo fica para o lado de quem olha: visto de frente, ele aponta para a direita.
const mola = (g) => [passo(g), -Math.cos(rad(g)), Math.sin(rad(g))];
const parede = (g) => [passo(g), FUNDO, Math.sin(rad(g))];
const chao = (g) => [passo(g), -Math.cos(rad(g)), -FUNDO];

export default function (p) {
  const { THREE, COR } = p;
  const tela = (posicao, giro) => {
    const m = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(6, 2 * FUNDO), new THREE.MeshBasicMaterial({ color: COR.chao, side: THREE.DoubleSide })));
    m.position.set(...posicao); m.rotation.x = giro;
  };
  tela([3, FUNDO + 0.02, 0], Math.PI / 2); tela([3, 0, -FUNDO - 0.02], 0);
  p.linha([[0, FUNDO, 0], [6, FUNDO, 0]], COR.apagado, 1.5);
  p.linha([[0, 0, -FUNDO], [6, 0, -FUNDO]], COR.apagado, 1.5);
  p.rotulo('seno, na parede', [5, FUNDO, 1.45], COR.turquesa);
  p.rotulo('cosseno, no chão', [4.6, FUNDO - 0.25, -FUNDO], COR.laranja);
  for (const g of [0, 180, 360, 720]) p.rotulo(`${g}°`, [passo(g), -FUNDO - 0.2, -FUNDO]);

  for (const [curva, cor] of [[mola, COR.apagado], [parede, 0x1d6f69], [chao, 0x8a5a1c]]) p.linha(amostrar(0, 720, 160, curva), cor, 1.5).material.depthWrite = false; // o traço forte passa por cima
  const tracos = [[mola, COR.claro], [parede, COR.turquesa], [chao, COR.laranja]].map(([curva, cor]) => ({ curva, linha: Object.assign(p.linha([], cor, 4), { renderOrder: 1 }), bola: p.bola(0.07, cor) }));
  const circulo = p.linha(amostrar(0, 360, 64, (g) => [0, -Math.cos(rad(g)), Math.sin(rad(g))]), COR.claro, 2);
  const raio = p.seta([0, 0, 0], [0, -1, 0], COR.claro, 0.025);
  const sombras = [COR.turquesa, COR.laranja].map((cor) => p.linha([], cor, 1.5, { tracejada: true }));

  const angulo = p.faixa('Ângulo θ', { min: 0, max: 720, passo: 1, valor: 30, unidade: '°', aoMudar: atualizar });
  const olhar = (nome, posicao) => p.botao(nome, () => { p.camera.position.set(...posicao); p.desenhar(); });
  olhar('De frente', [-9, 0, 0]); olhar('De lado', [3, -8.8, 0]); olhar('De cima', [3, -0.01, 8.8]); olhar('Inclinado', opcoes.camera);
  const cosseno = p.leitura('cos θ'), seno = p.leitura('sen θ');

  function atualizar() {
    const g = angulo.valor, x = passo(g), ponto = mola(g);
    for (const { curva, linha, bola } of tracos) { linha.pontos(g > 0 ? amostrar(0, g, Math.ceil(g / 5) + 1, curva) : []); bola.position.set(...curva(g)); }
    circulo.position.x = x; raio.mover([x, 0, 0], ponto);
    sombras[0].pontos([ponto, parede(g)]); sombras[1].pontos([ponto, chao(g)]);
    cosseno(br(Math.cos(rad(g)), 3)); seno(br(Math.sin(rad(g)), 3));
    p.desenhar();
  }
  atualizar();
}
