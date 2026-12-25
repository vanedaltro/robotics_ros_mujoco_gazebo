import { br } from '../palco.js';
import { etiqueta } from './_comum.js';

export const descricao = 'Um disco com riscos gira entre dois sensores, A e B. Ao lado, os sinais dos dois ao longo do tempo. Pontos brancos marcam as horas em que o programa leu os fios.';
export const dica = 'Veja quem muda primeiro, A ou B, e inverta o sentido. Depois acelere para 30 bordas por segundo e baixe as leituras para 10: a conta anda para trás, sem acusar nada.';
export const opcoes = { plano: true, altura: 3.6, alvo: [0, 0, 0], proporcao: 1.65 };

const RISCOS = 8, PASSO = (2 * Math.PI) / RISCOS, JANELA = 1.2, FI = Math.PI / 2 - PASSO * 0.625, resto4 = (n) => ((n % 4) + 4) % 4;
/** Estados em ordem para a frente: 00, 10, 11, 01. */
export const canais = (pos) => { const k = resto4(Math.floor(pos)); return [k === 1 || k === 2 ? 1 : 0, k >= 2 ? 1 : 0]; };
/** Compara duas leituras. Devolve [quanto somar, quantas perdidas]. */
export const passo = (antes, agora) => { const s = resto4(Math.floor(agora) - Math.floor(antes)); return [s === 1 ? 1 : s === 3 ? -1 : 0, s === 2 ? 1 : 0]; };

export default function (p) {
  const { COR, THREE } = p, liso = (cor) => new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide }), fora = new THREE.Group(), disco = new THREE.Group(); p.adicionar(fora); fora.add(disco); fora.rotation.x = Math.PI / 2; fora.position.set(-1.85, 0, -0.1);
  disco.add(new THREE.Mesh(new THREE.CircleGeometry(0.95, 64), liso(COR.risco)));
  for (let n = 0; n < RISCOS; n++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.9, 12, 1, FI - PASSO * 0.75 + n * PASSO, PASSO / 2), liso(n ? COR.claro : COR.amarelo)); r.position.z = 0.02; disco.add(r); }
  const sensor = (fi, nome, cor) => { const o = p.adicionar(new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), liso(cor))), em = (r) => [-1.85 + r * Math.cos(fi), -0.3, -0.1 + r * Math.sin(fi)]; o.position.set(...em(0.72)); p.rotulo(nome, em(1.15), cor); return o; };
  const sa = sensor(FI, 'A', COR.turquesa), sb = sensor(FI + 1.25 * PASSO, 'B', COR.laranja);
  const la = p.linha([], COR.turquesa, 3), lb = p.linha([], COR.laranja, 3), X = (idade) => 2.75 - (3.1 * idade) / JANELA; etiqueta(p, 'A', [-0.65, 0, 0.75], COR.turquesa); etiqueta(p, 'B', [-0.65, 0, -0.35], COR.laranja); p.rotulo('agora', [2.65, 0, 1.4], COR.apagado); p.linha([[2.75, 0, -0.75], [2.75, 0, 1.2]], COR.apagado, 1.5, { tracejada: true });
  const pontos = Array.from({ length: 160 }, () => { const o = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), liso(COR.claro))); o.rotation.x = Math.PI / 2; return o; });
  const vel = p.faixa('Bordas por segundo', { min: -40, max: 40, passo: 1, valor: 8 }), taxa = p.faixa('Leituras por segundo', { min: 5, max: 60, passo: 1, valor: 50 });
  const lr = p.leitura('Bordas de verdade'), lc = p.leitura('Conta do programa'), lp = p.leitura('Saltos sem sentido');
  let pos, t, conta, perdidas, antes, prox, hist, lidas;
  p.inicio(() => { pos = 0.5; t = conta = perdidas = prox = 0; antes = pos; hist = [[0, pos]]; lidas = []; });
  p.fisica(0.002, (h) => {
    t += h; const velha = Math.floor(pos); pos += vel.valor * h; if (Math.floor(pos) !== velha) hist.push([t, pos]);
    while (hist.length > 1 && hist[1][0] < t - JANELA) hist.shift();
    if (t >= prox) { prox = Math.max(prox + 1 / taxa.valor, t); const [d, q] = passo(antes, pos); conta += d; perdidas += q; antes = pos; lidas.push([t, ...canais(pos)]); while (lidas[0][0] < t - JANELA) lidas.shift(); }
  });
  p.quadro(() => {
    disco.rotation.z = (pos * PASSO) / 4; const [a, b] = canais(pos); sa.scale.setScalar(a ? 1.35 : 0.8); sb.scale.setScalar(b ? 1.35 : 0.8);
    [la, lb].forEach((l, c) => { const z0 = c ? -0.6 : 0.5, pts = []; hist.forEach(([ti, q], i) => { const de = Math.min(JANELA, t - ti), ate = t - (hist[i + 1]?.[0] ?? t), z = z0 + 0.5 * canais(q)[c]; pts.push([X(de), 0, z], [X(ate), 0, z]); }); l.pontos(pts); });
    pontos.forEach((o, i) => { const l = lidas[i >> 1]; o.visible = !!l; if (l) { const c = i & 1; o.position.set(X(t - l[0]), -0.2, (c ? -0.6 : 0.5) + 0.5 * l[1 + c]); } });
    lr(br(Math.floor(pos), 0)); lc(br(conta, 0)); lp(br(perdidas, 0));
  });
}
