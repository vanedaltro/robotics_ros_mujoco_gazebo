import { br, rk4 } from '../palco.js';

export const descricao = 'Um campo de direções: riscos inclinados em cada ponto do plano tempo por y. Uma curva laranja parte da altura escolhida e segue os riscos.';
export const dica = 'Mude o valor inicial: a curva laranja sempre segue os riscos e nunca cruza as outras. Troque a equação e veja quem converge, quem hesita e quem foge.';
export const opcoes = { plano: true, altura: 9.6, alvo: [3.2, 0, 0.2] };
export const estatica = true;

const EQUACOES = [
  { nome: 'y′ = t − y', f: (t, y) => t - y, y0: 1 },
  { nome: 'e′ = −2 sen e', f: (t, y) => -2 * Math.sin(y), y0: 3.12 },
  { nome: 'y′ = y²', f: (t, y) => y * y, y0: 1 },
];
const FIM = 4, TETO = 3.7, ESCALA = 1.6; // ESCALA estica o tempo na tela
const COLUNAS = 17, LINHAS = 15;

export default function (p) {
  const { COR, THREE } = p;
  const naTela = (t, y) => [t * ESCALA, 0, y];
  let atual = 0;

  p.linha([naTela(-0.15, 0), naTela(FIM + 0.2, 0)], COR.apagado, 1.5);
  p.linha([naTela(0, -TETO), naTela(0, TETO)], COR.apagado, 1.5);
  for (const t of [1, 2, 3, 4]) p.rotulo(String(t), naTela(t, -4.1));
  for (const y of [-3, 0, 3]) p.rotulo(br(y, 0), naTela(-0.22, y));
  p.rotulo('t (s)', naTela(2.5, -4.1));
  const titulo = p.rotulo('', naTela(2, 4.4), COR.claro);

  const riscos = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.01, 0.035), new THREE.MeshBasicMaterial({ color: COR.apagado }), COLUNAS * LINHAS));
  const familia = [-3, -2, -1, 0, 0.5, 2, 3].map(() => p.linha([], COR.turquesa, 1.5));
  const curva = p.linha([], COR.laranja, 5), partida = p.bola(0.13, COR.laranja);

  const inicial = p.faixa('Valor inicial', { min: -3.14, max: 3.14, passo: 0.01, valor: 1, aoMudar: atualizar });
  p.botao('Trocar a equação', () => { atual = (atual + 1) % EQUACOES.length; inicial.definir(EQUACOES[atual].y0); desenharCampo(); atualizar(); }, { destaque: true });
  const emTres = p.leitura('Valor em t = 3');

  /** Segue o campo até o fim ou até sair pelo teto. */
  function seguir(y0) {
    const { f } = EQUACOES[atual], h = 0.01, pontos = [naTela(0, y0)];
    let x = [0, y0], em3 = null;
    for (let i = 1; i <= FIM / h && Math.abs(x[1]) < TETO; i++) {
      x = rk4(([t, y]) => [1, f(t, y)], x, h);
      if (Math.abs(x[1]) < TETO) pontos.push(naTela(...x));
      if (i === 300) em3 = x[1];
    }
    return { pontos, em3 };
  }

  function desenharCampo() {
    const { nome, f } = EQUACOES[atual], peca = new THREE.Object3D();
    titulo.texto(nome);
    for (let i = 0; i < COLUNAS; i++) for (let j = 0; j < LINHAS; j++) {
      const t = (FIM * i) / (COLUNAS - 1), y = -3.5 + (7 * j) / (LINHAS - 1);
      peca.position.set(t * ESCALA, 0.5, y);
      peca.rotation.y = -Math.atan2(f(t, y), ESCALA);
      peca.updateMatrix(); riscos.setMatrixAt(i * LINHAS + j, peca.matrix);
    }
    riscos.instanceMatrix.needsUpdate = true;
    [-3, -2, -1, 0, 0.5, 2, 3].forEach((y0, i) => familia[i].pontos(seguir(y0).pontos));
  }

  function atualizar() {
    const { pontos, em3 } = seguir(inicial.valor);
    curva.pontos(pontos); partida.position.set(...pontos[0]); partida.position.y = -1;
    emTres(em3 === null || Math.abs(em3) > TETO ? 'saiu do quadro' : br(em3, 4));
    p.desenhar();
  }
  desenharCampo(); atualizar();
}
