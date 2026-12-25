import { br } from '../palco.js';
import { E, Mundo, montar, quadro } from './_garcom.js';

export const descricao = 'Um robô garçom vai da base à cozinha, pega um copo e entrega na sala. Embaixo, uma placa para cada estado; a acesa é a atual, e a seta laranja é a última troca.';
export const dica = 'Derrube o copo enquanto ele leva: ele entrega vento. Ponha a seta que falta e derrube de novo. Depois feche a porta.';
export const opcoes = { camera: [0, -2.6, 6.95], alvo: [0, 0.08, 0], proporcao: 1.2, girar: false };

const LUGAR = { livre: [-1.75, -0.55], buscando: [-0.58, -0.55], pegando: [0.58, -0.55], levando: [1.75, -0.55], 'pedindo ajuda': [-1.75, -1.55], carregando: [-0.58, -1.55], 'indo carregar': [0.58, -1.55], entregando: [1.75, -1.55] };
const SETAS = [['livre', 'buscando'], ['buscando', 'pegando'], ['pegando', 'levando'], ['levando', 'entregando'], ['entregando', 'livre'], ['livre', 'indo carregar'], ['buscando', 'indo carregar'], ['levando', 'indo carregar'], ['indo carregar', 'carregando'], ['carregando', 'livre'], ['carregando', 'levando'], ['buscando', 'pedindo ajuda'], ['pedindo ajuda', 'buscando']];
const PRAZO = 4; // s parado sem conseguir andar

export default function (p) {
  const { COR } = p, m = new Mundo(), desenhar = montar(p, m), q = quadro(p); SETAS.forEach(([a, b]) => q.fio(LUGAR[a], LUGAR[b]));
  const placas = Object.fromEntries(Object.entries(LUGAR).map(([n, [x, y]]) => [n, q.placa(n, x, y, 1.02)])), ultima = p.seta([0, 0, 0.12], [1, 0, 0.12], COR.laranja, 0.022);
  let estado, evento, de, parado, falta = true;
  const troca = (novo, porque) => { de = estado; estado = novo; evento = porque; m.relogio = 0; parado = 0; };
  p.botao('Derrubar o copo', () => { if (!m.copo) return; m.derrubar(); if (falta) evento = 'copo caiu: ignorado'; else if (estado === 'levando') troca('buscando', 'copo caiu'); }, { destaque: true });
  const bs = p.botao('Pôr a seta que falta', () => { falta = !falta; bs.textContent = falta ? 'Pôr a seta que falta' : 'Tirar a seta "copo caiu"'; }), bp = p.botao('Fechar a porta', () => { m.porta = !m.porta; bp.textContent = m.porta ? 'Fechar a porta' : 'Abrir a porta'; if (m.porta && estado === 'pedindo ajuda') troca(m.copo ? 'levando' : 'buscando', 'ajudaram'); });
  p.botao('Gastar a bateria', () => { m.bateria = Math.min(m.bateria, 24); });
  const le = p.leitura('Último evento'), lb = p.leitura('Bateria'), lc = p.leitura('Copos entregues'), lv = p.leitura('Entregas de vento');
  p.inicio(() => { m.zerar(); m.porta = true; bp.textContent = 'Fechar a porta'; estado = 'livre'; de = null; evento = 'nenhum'; parado = 0; });
  p.fisica(0.01, (h) => {
    m.sentir(h); if (m.precisa && ['livre', 'buscando', 'levando'].includes(estado)) return troca('indo carregar', 'bateria baixa');
    const vai = (lugar, chegou) => { const r = m.ir(lugar); if (r === 'sim') return troca(chegou, 'cheguei'); parado = r === 'nao' ? parado + h : 0; if (parado > PRAZO) troca('pedindo ajuda', 'prazo'); };
    if (estado === 'livre') { if (m.demora(0.8) === 'sim') troca('buscando', 'pedido'); }
    else if (estado === 'buscando') vai('cozinha', 'pegando');
    else if (estado === 'pegando') { if (m.pegar() === 'sim') troca('levando', 'peguei'); }
    else if (estado === 'levando') vai('sala', 'entregando');
    else if (estado === 'entregando') { if (m.entregar() === 'sim') troca('livre', 'entreguei'); }
    else if (estado === 'indo carregar') vai('base', 'carregando');
    else if (estado === 'carregando' && m.carregar() === 'sim') troca(m.copo ? 'levando' : 'livre', m.copo ? 'carreguei, com o copo' : 'carreguei');
  });
  p.quadro(() => {
    desenhar(estado === 'pedindo ajuda'); for (const [n, pintar] of Object.entries(placas)) pintar(n === estado ? (n === 'pedindo ajuda' ? COR.vermelho : COR.turquesa) : null);
    ultima.visible = !!de; if (de) { const [a, b] = [LUGAR[de], LUGAR[estado]].map(([x, y]) => [x * E, y]), d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], sai = Math.min(0.65 / Math.abs(u[0] || 1e-9), 0.17 / Math.abs(u[1] || 1e-9)); ultima.mover([a[0] + u[0] * sai, a[1] + u[1] * sai, 0.12], [b[0] - u[0] * sai, b[1] - u[1] * sai, 0.12]); }
    le(evento); lb(`${br(m.bateria, 0)}%`); lc(`${m.entregas}`); lv(`${m.vento}`);
  });
}
