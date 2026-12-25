import { br } from '../palco.js';

export const descricao = 'Duas câmeras lado a lado, vistas de cima, olham o mesmo ponto. Embaixo, a imagem de cada uma com o ponto em colunas diferentes. Uma barra mostra a faixa de distâncias possíveis para um pequeno erro de pixel.';
export const dica = 'Afaste o ponto e veja a barra laranja crescer muito mais que a distância. Depois separe as câmeras: a barra encolhe.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0], proporcao: 1.4 };
export const estatica = true;

const F = 400, LARGA = 320;
/** Distâncias possíveis para um erro de ± `erro` pixels na disparidade. */
export function trena(z, base, erro) { const d = (F * base) / z; return { d, perto: (F * base) / (d + erro), longe: d > erro ? (F * base) / (d - erro) : Infinity }; }

export default function (p) {
  const { COR } = p, X = (z) => -1.6 + z * 0.265, LADO = 2.2, Y = (m) => 0.62 + m * LADO, FIM = 12.2; // o eixo lateral é ampliado: retas continuam retas
  const cams = [COR.turquesa, COR.amarelo].map((cor) => { const c = p.caixote(0.16, 0.1, 0.12, cor), l = p.caixote(0.07, 0.1, 0.07, COR.claro); l.position.x = 0.11; c.add(l); return c; }), raios = [p.linha([], COR.turquesa, 2.5), p.linha([], COR.amarelo, 2.5)], bordas = [0, 1].map(() => p.linha([], COR.laranja, 1.5, { tracejada: true })), ponto = p.bola(0.06, COR.claro), barra = p.caixote(1, 0.05, 0.07, COR.laranja);
  p.linha([[X(0), 0.1, -0.02], [X(12), 0.1, -0.02]], COR.apagado, 1.5); for (const m of [0, 2, 4, 6, 8, 10, 12]) { p.linha([[X(m), 0.1, -0.02], [X(m), 0.1, -0.07]], COR.apagado, 1.5); p.rotulo(m === 12 ? '12 m' : `${m}`, [X(m), 0, -0.17]); } p.rotulo('de cima (lados ampliados 8 vezes)', [X(0), 0, 1.4]).center.set(0, 0.5);
  const IMG = 1.45, telas = [-0.8, 0.8].map((x, i) => { const cor = i ? COR.amarelo : COR.turquesa; p.linha([[x - IMG / 2, 0, -1.35], [x + IMG / 2, 0, -1.35], [x + IMG / 2, 0, -0.62], [x - IMG / 2, 0, -0.62], [x - IMG / 2, 0, -1.35]], cor, 2); p.linha([[x, 0.05, -1.35], [x, 0.05, -0.62]], COR.risco, 1.5); p.rotulo(i ? 'imagem da direita' : 'imagem da esquerda', [x, 0, -0.48], cor); return { x, bola: p.bola(0.05, COR.claro), risco: p.linha([], COR.laranja, 4) }; });
  const muda = { aoMudar: atualizar }, z = p.faixa('Distância do ponto', { min: 1, max: 10, passo: 0.5, valor: 2, unidade: 'm', ...muda }), base = p.faixa('Distância entre câmeras', { min: 5, max: 30, passo: 1, valor: 10, unidade: 'cm', ...muda }), erro = p.faixa('Erro na disparidade', { min: 0, max: 1, passo: 0.1, valor: 0.5, unidade: 'px', ...muda });
  const ld = p.leitura('Disparidade'), lf = p.leitura('A conta diz entre'), le = p.leitura('Tamanho da dúvida');
  function atualizar() {
    const Z = z.valor, B = base.valor / 100, r = trena(Z, B, erro.valor), yE = B / 2, yD = -B / 2; cams[0].position.set(X(0) - 0.08, 0, Y(yE)); cams[1].position.set(X(0) - 0.08, 0, Y(yD)); // ponto no meio das duas câmeras
    raios[0].pontos([[X(0), 0, Y(yE)], [X(FIM), 0, Y(yE - (yE / Z) * FIM)]].map((q, i) => (i && q[2] < -0.02 ? cortar(yE, -yE / Z) : q))); raios[1].pontos([[X(0), 0, Y(yD)], [X(Z), 0, Y(0)]]); ponto.position.set(X(Z), -0.1, Y(0));
    // a borda da dúvida sai da câmera da direita e cruza o raio da esquerda nas distâncias extremas
    const alcance = (v) => Math.min(FIM, v); [r.perto, r.longe].forEach((v, i) => { const m = -yE / Z + B / (v === Infinity ? 1e9 : v), q = alcance(v); bordas[i].pontos([[X(0), 0.02, Y(yD)], [X(q), 0.02, Y(yD + m * q)]]); });
    const a = X(r.perto), b = X(alcance(r.longe)); barra.scale.x = Math.max(0.01, b - a); barra.position.set((a + b) / 2, -0.1, 0.02);
    const px = IMG / LARGA, uE = (F * yE) / Z, uD = -(F * yE) / Z; [uE, uD].forEach((u, i) => { const t = telas[i], x = t.x + Math.max(-IMG / 2, Math.min(IMG / 2, u * px)); t.bola.position.set(x, -0.1, -0.98); t.risco.pontos([[t.x, -0.05, -1.2], [x, -0.05, -1.2]]); });
    ld(`${br(r.d, 1)} px`); lf(`${br(r.perto, 2)} e ${r.longe === Infinity ? 'infinito' : br(r.longe, 2)} m`); le(r.longe === Infinity ? 'sem fim' : `${br(r.longe - r.perto, 2)} m`); p.desenhar();
  }
  const cortar = (y0, m) => { const q = (-0.02 - Y(y0)) / LADO / m; return [X(q), 0, -0.02]; };
  atualizar();
}
