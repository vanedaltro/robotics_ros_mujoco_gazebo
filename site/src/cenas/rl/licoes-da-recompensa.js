import { br } from '../palco.js';
import { desenharCao, faixas } from './_cao.js';
import { LICOES, ler } from './_andadas.js';

export const descricao = 'O mesmo robô treinado com notas diferentes, sempre com ordem de andar a 0,6 metro por segundo. Quem só ganha por velocidade fica parado na prova, anda tremendo se o ruído do treino volta, e trota limpo quando a nota tem o relógio das patas.';
export const dica = 'Compare as faixas das patas. Na recompensa completa aparecem as diagonais do trote; com tremor, só confusão.';
export const opcoes = { camera: [0.3, -2.1, 0.8], alvo: [0, 0, 0.5] };

const CASOS = [['parado', 'só velocidade'], ['treme', 'só velocidade, com o tremor do treino'], ['completo', 'nota completa']], N = 100, INICIO = 50;
export default function (p) {
  const cao = desenharCao(p, p.COR.turquesa), tiras = faixas(p, { em: [-0.4, 0.5, 1.12], largura: 1.05, n: N }), riscos = Array.from({ length: 13 }, () => p.linha([[0, -0.5, 0], [0, 0.5, 0]], p.COR.risco, 2)); let qual = 0, t;
  const b = p.botao(`Nota: ${CASOS[0][1]}`, () => { qual = (qual + 1) % 3; b.textContent = `Nota: ${CASOS[qual][1]}`; p.recomecar(); }, { destaque: true }), lv = p.leitura('Velocidade média'), la = p.leitura('Andou');
  const clipe = () => LICOES[CASOS[qual][0]];
  function mostrar() { const k = INICIO + Math.floor(t * 50), q = ler(clipe(), k), x0 = ler(clipe(), INICIO).pos[0], x = q.pos[0]; cao.pose([0, q.pos[1], q.pos[2]], q.quat, q.juntas); cao.pintar(q.chao); tiras.marcar(Math.min(1, (k - INICIO) / N)); riscos.forEach((r, i) => { r.position.x = 1.2 - ((((i * 0.2 + x) % 2.6) + 2.6) % 2.6); }); lv(`${br((x - x0) / Math.max(0.02, t), 2)} m/s`); la(`${br(x - x0, 2)} m`); }
  p.inicio(() => { t = 0; tiras.refazer((i, k) => ler(clipe(), INICIO + k).chao[i]); mostrar(); }); p.quadro((_, dt) => { if (dt <= 0) return; t += dt * 0.7; if (t > 2) p.recomecar(); else mostrar(); });
}
