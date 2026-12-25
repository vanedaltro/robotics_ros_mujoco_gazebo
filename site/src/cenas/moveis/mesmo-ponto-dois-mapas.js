import { br } from '../palco.js';
import { baseDiferencial, rad } from './_comum.js';

export const descricao = 'Um robô parado em (2, 3) no piso da sala vê um obstáculo à frente. Setas mostram os eixos da sala e os do robô, e o caminho da origem até o obstáculo.';
export const dica = 'Gire só o rumo: no robô, o obstáculo não muda de coordenada. No mapa, muda. Depois ligue a ordem trocada e veja onde o ponto vai parar.';
export const opcoes = { camera: [0.5, -4.4, 10.4], alvo: [0.5, 1.9, 0], proporcao: 1.35 };
export const estatica = true;

const ROBO = [2, 3];
export const gira = ([x, y], g) => { const c = Math.cos(rad(g)), s = Math.sin(rad(g)); return [c * x - s * y, s * x + c * y]; };
const soma = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const certo = (ponto, g) => soma(gira(ponto, g), ROBO);
export const trocado = (ponto, g) => gira(soma(ponto, ROBO), g);

export default function (p) {
  const { COR } = p, Z = 0.05, no = ([x, y], z = Z) => [x, y, z], par = ([x, y]) => `(${br(x, 2)}; ${br(y, 2)}) m`;
  p.piso(16, 16);
  p.seta([0, 0, Z], [1.3, 0, Z], COR.apagado, 0.035); p.seta([0, 0, Z], [0, 1.3, Z], COR.apagado, 0.035);
  p.rotulo('x do mapa', [1.75, -0.1, 0]); p.rotulo('y do mapa', [0, 1.65, 0]);
  const { robo } = baseDiferencial(p, COR.turquesa); robo.scale.setScalar(3); robo.position.set(...ROBO, 0);
  p.linha([[0, 0, Z], no(ROBO)], COR.claro, 2, { tracejada: true });
  const frente = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.035), esquerda = p.seta([0, 0, 0], [0, 1, 0], COR.azul, 0.035), nomeF = p.rotulo('frente', [0, 0, 0], COR.turquesa), nomeE = p.rotulo('esquerda', [0, 0, 0], COR.azul);
  const visada = p.linha([], COR.laranja, 3), cone = p.caixote(0.26, 0.26, 0.5, COR.laranja);
  const fantasma = p.caixote(0.26, 0.26, 0.5, COR.vermelho), nomeT = p.rotulo('some antes de girar', [0, 0, 0], COR.vermelho);
  let mostrar = false; const muda = { aoMudar: atualizar };
  const rumo = p.faixa('Rumo do robô', { min: -180, max: 180, passo: 5, valor: 90, unidade: '°', ...muda });
  const x = p.faixa('À frente', { min: 0, max: 2, passo: 0.1, valor: 1, unidade: 'm', ...muda }), y = p.faixa('À esquerda', { min: -2, max: 2, passo: 0.1, valor: 0, unidade: 'm', ...muda });
  p.botao('Mostrar a ordem trocada', (b) => { mostrar = !mostrar; b.textContent = mostrar ? 'Esconder a ordem trocada' : 'Mostrar a ordem trocada'; atualizar(); }, { destaque: true });
  const lr = p.leitura('No robô'), lm = p.leitura('No mapa'), lt = p.leitura('Ordem trocada');

  function atualizar() {
    const g = rumo.valor, ponto = [x.valor, y.valor], fim = certo(ponto, g), erro = trocado(ponto, g), a = soma(ROBO, gira([1.5, 0], g)), b = soma(ROBO, gira([0, 1.2], g));
    robo.rotation.z = rad(g); frente.mover(no(ROBO, 0.5), no(a, 0.5)); esquerda.mover(no(ROBO, 0.5), no(b, 0.5));
    nomeF.position.set(...soma(ROBO, gira([1.8, 0.3], g)), 0.5); nomeE.position.set(...soma(ROBO, gira([0, 1.55], g)), 0.5);
    visada.pontos([no(ROBO), no(soma(ROBO, gira([ponto[0], 0], g))), no(fim)]); cone.position.set(...fim, 0.25);
    fantasma.visible = nomeT.visible = mostrar; fantasma.position.set(...erro, 0.25); nomeT.position.set(...erro, 0.85);
    lr(par(ponto)); lm(par(fim)); lt(mostrar ? par(erro) : 'escondida'); p.desenhar();
  }
  atualizar();
}
