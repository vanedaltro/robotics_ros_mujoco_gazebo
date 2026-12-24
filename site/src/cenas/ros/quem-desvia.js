import { br } from '../palco.js';

export const descricao = 'Robôs em círculo trocam de lugar com o que está do outro lado, todos ao mesmo tempo, sem conversar. Se cada um acha que o desvio é todo dele, eles hesitam de um lado para o outro. Se cada um faz metade, passam com menos hesitação.';
export const dica = 'Comece com dois robôs e conte as trocas de lado. Mude para "cada um faz metade". Depois ponha oito.';
export const opcoes = { plano: true, altura: 9.4, alvo: [0, 0, 0], proporcao: 1.1 };

const H = 0.1, RAIO = 0.25, HORIZONTE = 4, OPCOES = [[0, 0]]; for (let r = 1; r <= 8; r++) for (let a = 0; a < 48; a++) OPCOES.push([(r / 8) * Math.cos((a * Math.PI) / 24), (r / 8) * Math.sin((a * Math.PI) / 24)]);
const tempo = (px, py, ux, uy) => { const R = 2 * RAIO + 0.05, a = ux * ux + uy * uy, b = ux * px + uy * py, c = px * px + py * py - R * R; if (c < 0) return b > 0 ? 0 : Infinity; const d = b * b - a * c; return d > 0 && b > 0 ? (b - Math.sqrt(d)) / Math.max(a, 1e-9) : Infinity; };
/** A opção mais parecida com a querida, pagando caro por batida próxima. O mesmo do danca.py. */
export function escolher(i, P, V, q, dividir) {
  let melhor = q, menor = Infinity; for (const o of [q, ...OPCOES]) { let t = Infinity; for (let j = 0; j < P.length; j++) if (j !== i) t = Math.min(t, dividir ? tempo(P[j][0] - P[i][0], P[j][1] - P[i][1], 2 * o[0] - V[i][0] - V[j][0], 2 * o[1] - V[i][1] - V[j][1]) : tempo(P[j][0] - P[i][0], P[j][1] - P[i][1], o[0] - V[j][0], o[1] - V[j][1])); const c = Math.hypot(o[0] - q[0], o[1] - q[1]) + (t < HORIZONTE ? 2 / Math.max(t, 0.02) : 0); if (c < menor) { menor = c; melhor = o; } } return melhor;
}
export default function (p) {
  const { COR, THREE } = p, cores = [COR.turquesa, COR.laranja, COR.amarelo, COR.azul, COR.claro, COR.vermelho, 0x9ad17b, 0xc792ea], corpos = cores.map((c) => { const m = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(RAIO, 36), new THREE.MeshBasicMaterial({ color: c, side: 2 }))); m.rotation.x = Math.PI / 2; return m; }), linhas = cores.map((c) => p.linha([], c, 3));
  let n = 2, dividir = false, P, V, M, velho, t, resto, lado, viradas, folga, fim; const b = p.botao('Regra: tudo é comigo', () => { dividir = !dividir; b.textContent = dividir ? 'Regra: cada um faz metade' : 'Regra: tudo é comigo'; p.recomecar(); }, { destaque: true }), c = p.botao('Pôr 8 robôs', () => { n = n === 2 ? 8 : 2; c.textContent = n === 2 ? 'Pôr 8 robôs' : 'Voltar a 2'; p.recomecar(); }), lt = p.leitura('Tempo'), lv = p.leitura('Trocas de lado, por robô'), lf = p.leitura('Menor folga');
  let filme; p.inicio(() => { const r = n === 2 ? 3 : 4; P = Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n + 0.05 * (Math.random() - 0.5); return [r * Math.cos(a), r * Math.sin(a)]; }); M = P.map(([x, y]) => [-x, -y]); V = P.map(() => [0, 0]); velho = P.map((x) => [...x]); filme = P.map((x) => [[x[0], 0.05, x[1]]]); lado = P.map(() => 0); t = resto = viradas = fim = 0; folga = 9; mostrar(1); });
  function passo() {
    const novo = P.map((x, i) => { const dx = M[i][0] - x[0], dy = M[i][1] - x[1], d = Math.hypot(dx, dy), s = Math.min(1, d / H / 3) / Math.max(d, 1e-9); return escolher(i, P, V, [dx * s, dy * s], dividir); }); velho = P;
    novo.forEach((v, i) => { const g = V[i][0] * v[1] - V[i][1] * v[0], longe = Math.hypot(M[i][0] - P[i][0], M[i][1] - P[i][1]) > 0.6; if (longe && Math.abs(g) > 0.02) { if (lado[i] && Math.sign(g) !== lado[i]) viradas++; lado[i] = Math.sign(g); } }); V = novo; P = P.map((x, i) => [x[0] + H * V[i][0], x[1] + H * V[i][1]]); t += H;
    P.forEach((x, i) => { filme[i].push([x[0], 0.05, x[1]]); for (let j = 0; j < i; j++) folga = Math.min(folga, Math.hypot(x[0] - P[j][0], x[1] - P[j][1]) - 2 * RAIO); }); if (P.every((x, i) => Math.hypot(M[i][0] - x[0], M[i][1] - x[1]) < 0.1) || t > 40) fim = 1e-9;
  }
  function mostrar(s) { corpos.forEach((m, i) => { m.visible = i < n; if (i < n) m.position.set(velho[i][0] + s * (P[i][0] - velho[i][0]), -0.1, velho[i][1] + s * (P[i][1] - velho[i][1])); linhas[i].pontos(i < n ? filme[i] : []); }); lt(`${br(t, 1)} s`); lv(br(viradas / n, 0)); lf(folga > 8 ? '…' : folga < 0 ? 'encostou' : `${br(100 * folga, 0)} cm`); }
  p.quadro((_, dt) => { if (dt <= 0) return; if (fim) { fim += dt; if (fim > 2.5) p.recomecar(); return; } resto += dt; while (resto >= H && !fim) { passo(); resto -= H; } mostrar(Math.min(1, resto / H)); });
}
