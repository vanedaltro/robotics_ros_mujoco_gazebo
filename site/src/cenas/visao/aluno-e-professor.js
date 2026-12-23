import { br } from '../palco.js';
import { angulos, braco, bytes, painel } from './_braco.js';
import { AULAS } from './_dados-imitacao.js';

export const descricao = 'O braço tenta pegar um copo, comandado só pela rede que copiou o professor. No fundo, a foto que a rede recebe. Um botão troca o aluno, com o copo no mesmo lugar.';
export const dica = 'Compare o que a rede manda com o que o professor faria. O que só copiou fecha a mão no ar e sobe assim mesmo. O corrigido no caminho paira em cima do copo sem se decidir.';
export const opcoes = { camera: [1.12, -0.88, 0.66], alvo: [0.1, -0.06, 0.25], proporcao: 1.45 };

export const QUEM = [['copia', 'só copiou'], ['esbarroes', 'aula com esbarrões'], ['correcao', 'corrigido no caminho']], quer = (a) => (a[3] > 0.5 ? (a[2] > 0.5 ? 'fechar e subir' : 'fechar os dedos') : a[2] < -0.2 ? 'descer' : a[2] > 0.2 ? 'subir aberta' : Math.hypot(a[0], a[1]) > 0.2 ? 'chegar perto' : 'ficar parada');
/** Toca gravações { q, fotos, aluno, certas }; usada também pela cena da frase. */
export function tocar(p, gravacoes, { classes, nomes, prefixo, legenda }) {
  const { COR } = p, itens = gravacoes.map((g) => ({ ...g, q: angulos(g.q), fotos: g.fotos.map(bytes) })); p.piso(2.4, 24);
  const robo = braco(p, classes), quadro = painel(p, 0.42, [-0.3, -0.26, 0.4], [1.12, -0.88, 0.5]), titulo = p.rotulo('', [-0.3, -0.26, 0.64], COR.claro); 
  let qual = 0, relogio = 0, foto; const troca = p.botao(`${prefixo}: ${nomes[0]}`, () => { qual = (qual + 1) % itens.length; troca.textContent = `${prefixo}: ${nomes[qual]}`; p.recomecar(); }, { destaque: true });
  const la = p.leitura('A rede manda'), lp = p.leitura('O professor faria'), lr = p.leitura('Resultado');
  const pose = () => { const e = itens[qual], k = Math.min(e.aluno.length - 1, Math.floor(relogio * 10)), f = Math.min(e.fotos.length - 1, Math.floor(k / 4)), fim = relogio * 10 >= e.aluno.length; robo.pose(e.q, relogio * 10); if (f !== foto) quadro.pintar(e.fotos[(foto = f)]); la(quer(e.aluno[k])); lp(quer(e.certas[k])); lr(fim ? e.resultado : `${br(relogio, 1)} s`); };
  p.inicio(() => { relogio = 0; foto = undefined; titulo.texto(legenda(qual)); pose(); }); p.quadro((_, dt) => { if (dt > 0) { relogio += 0.6 * dt; if (relogio > 6) { relogio = 0; foto = undefined; } pose(); } });
}
export default function (p) { tocar(p, QUEM.map(([n]) => AULAS[n]), { classes: [0], nomes: QUEM.map(([, n]) => n), prefixo: 'Aluno', legenda: () => 'o que a rede vê' }); }
