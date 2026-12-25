import { br } from '../palco.js';
import { montarAviao } from './_comum.js';
import { VOOS } from './_voos-cessna.js';

export const descricao = 'O Cessna do projeto, gravado do JSBSim, muda para uma rota 180 m a leste. O desvio lateral está ampliado cinco vezes e a inclinação, duas.';
export const dica = 'Com 50 m de aviso ele passa da rota nova e volta. Aumente o aviso até a curva encaixar. Depois acelere para 110 nós e veja se o mesmo aviso ainda serve.';
export const opcoes = { camera: [-3.6, 1.1, 2.9], alvo: [0.1, -0.35, 0], proporcao: 1.4 };

const PONTOS = [[0, 0], [700, 0], [1600, 180], [4000, 180]], K = 1 / 620, LADO = 5, CADA = 0.5, X0 = -2.9;
const lugar = ([n, e], z = 0) => [X0 + n * K, 0.4 - e * K * LADO, z];
/** Norte, leste (m), altura (m) e rolagem (rad) no instante t. */
export function instante({ linhas }, t) {
  const s = Math.min(linhas.length - 1.001, t / CADA), k = Math.floor(s), m = linhas[k].map((v, i) => v + (s - k) * (linhas[k + 1][i] - v));
  return { n: m[0], e: m[1], h: m[2] / 10, rola: m[3] / 1000 };
}

export default function (p) {
  const { COR } = p;
  const piso = p.piso(9, 30), aviao = montarAviao(p), feito = p.linha([], COR.turquesa, 4); piso.position.z = -0.25; aviao.grupo.rotation.order = 'ZYX'; aviao.grupo.scale.setScalar(0.3);
  p.linha(PONTOS.map((q) => lugar(q)), COR.claro, 2, { tracejada: true });
  PONTOS.slice(1, 3).forEach((q) => { p.bola(0.05, COR.claro).position.set(...lugar(q)); });
  const troca = [0, 1].map(() => p.linha([], COR.laranja, 4)), nome = p.rotulo('troca de ponto', [0, 0, 0], COR.laranja);
  const aviso = p.escolha('Avisar da curva', [['50', '50 m antes'], ['150', '150 m antes'], ['250', '250 m antes'], ['400', '400 m antes']], { aoMudar: () => p.recomecar() });
  const nos = p.escolha('Velocidade', [['95', '95 nós (51 m/s)'], ['110', '110 nós (59 m/s)']], { aoMudar: () => p.recomecar() });
  const le = p.leitura('Leste agora'), lm = p.leitura('Passou da rota'), lr = p.leitura('Maior inclinação');
  let voo, t = 0, pontos;
  p.inicio(() => {
    voo = VOOS[nos.valor][aviso.valor]; t = 0; pontos = [];
    troca.forEach((l, i) => { const [n, e] = PONTOS[i + 1], x = n - Number(aviso.valor), y = i ? 180 * (1 - Number(aviso.valor) / 900) : e; l.pontos([lugar([x, y - 25]), lugar([x, y + 25])]); });
    const q = lugar([700 - Number(aviso.valor), 0]); nome.position.set(q[0], q[1] + 0.35, 0.1);
    const passou = voo.lesteMax - 180; lm(passou > 0 ? `${br(passou, 0)} m` : 'não passou'); lr(`${br(voo.rolagem, 0)}°`);
  });
  p.quadro((_, dt) => {
    const fim = (voo.linhas.length - 1) * CADA; t += Math.max(0, dt) * 5; if (t > fim + 7) { p.recomecar(); }
    const agora = Math.min(t, fim), s = instante(voo, agora), q = lugar([s.n, s.e], 0.012 * s.h), antes = instante(voo, Math.max(0, agora - 0.5));
    if (!pontos.length || q[0] - pontos.at(-1)[0] > 0.015) { pontos.push(q); feito.pontos(pontos); }
    aviao.grupo.position.set(q[0], q[1], q[2] + 0.06); aviao.grupo.rotation.set(2 * s.rola, 0, -Math.atan2(LADO * (s.e - antes.e), Math.max(1, s.n - antes.n))); aviao.helice.rotation.x += 12 * dt;
    le(`${br(s.e, 0)} m`);
  });
}
