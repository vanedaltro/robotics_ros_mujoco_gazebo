import { br } from '../palco.js';
import { PE, desenharCao, dobrar, faixas } from './_cao.js';

export const descricao = 'Um quadrúpede mexendo as patas conforme um relógio. As quatro faixas atrás dele mostram quando cada pata está no chão. Trocar o jeito de andar só muda o horário em que cada pata sai.';
export const dica = 'Troque o andar e olhe as faixas, não as pernas. Depois diminua o tempo no chão até aparecer um instante sem nenhuma pata apoiada.';
export const opcoes = { camera: [0.3, -2.1, 0.8], alvo: [0, 0, 0.5] };

export const ANDARES = { trote: { fase: [0, 0.5, 0.5, 0], chao: 0.5 }, caminhada: { fase: [0.75, 0.25, 0, 0.5], chao: 0.8 }, 'pulo de coelho': { fase: [0, 0, 0.5, 0.5], chao: 0.45 }, canguru: { fase: [0, 0, 0, 0], chao: 0.5 } };
/** Pata no chão na primeira parte do ciclo; no resto, no ar. */
export const toca = (f, fase, chao) => (f + fase) % 1 < chao;
export default function (p) {
  const nomes = Object.keys(ANDARES), N = 100; let qual = 0, f, andou = 0; const cao = desenharCao(p, p.COR.turquesa), tiras = faixas(p, { em: [-0.4, 0.5, 1.12], largura: 1.05, n: N }), riscos = Array.from({ length: 9 }, () => p.linha([[0, -0.4, 0], [0, 0.4, 0]], p.COR.risco, 2));
  const b = p.botao('Andar: trote', () => { qual = (qual + 1) % nomes.length; b.textContent = `Andar: ${nomes[qual]}`; fc.definir(ANDARES[nomes[qual]].chao); refazer(); }, { destaque: true }), fc = p.faixa('Tempo no chão', { min: 0.3, max: 0.9, passo: 0.05, valor: 0.5, casas: 2, aoMudar: () => refazer() }), l1 = p.leitura('Patas no chão'), l2 = p.leitura('Menor apoio do ciclo');
  const fase = () => ANDARES[nomes[qual]].fase, quantas = (g) => fase().filter((o) => toca(g, o, fc.valor)).length;
  function refazer() { tiras.refazer((i, k) => toca(k / N, fase()[i], fc.valor)); l2(`${Math.min(...Array.from({ length: N }, (_, k) => quantas(k / N)))}`); mostrar(); }
  function mostrar() {
    const c = fc.valor, PASSO = 0.14, juntas = fase().flatMap((o) => { const g = (f + o) % 1, u = g < c ? g / c : (g - c) / (1 - c), x = g < c ? PASSO * (0.5 - u) : PASSO * (u - 0.5), z = g < c ? 0 : 0.06 * Math.sin(Math.PI * u); return [0, ...dobrar(x, -0.3 + PE + z)]; });
    cao.pose([0, 0, 0.3], [1, 0, 0, 0], juntas); cao.pintar(fase().map((o) => toca(f, o, c))); tiras.marcar(f); l1(`${quantas(f)}`); riscos.forEach((r, i) => { r.position.x = 0.9 - ((i * 0.2 + andou) % 1.8); });
  }
  p.inicio(() => { f = andou = 0; refazer(); }); p.quadro((_, dt) => { if (dt <= 0) return; f = (f + dt * 0.7) % 1; andou += (dt * 0.7 * 0.14) / fc.valor; mostrar(); });
}
