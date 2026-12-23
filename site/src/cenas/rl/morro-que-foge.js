import { br, limitar } from '../palco.js';
import { sorteador, superficie } from '../estimacao/_comum.js';
import { nuvem } from './_rede.js';

export const descricao = 'Dois terrenos lado a lado mostram a nota de cada par de ganhos. No da esquerda a prova é difícil desde o começo e as tentativas caem numa planície. No da direita a dificuldade sobe aos poucos e as tentativas acompanham o morro.';
export const dica = 'Cada bolinha é uma tentativa; a altura é quantos empurrões ela aguenta. Na planície todas tiram zero e ninguém sabe para onde ir. No currículo, o morro começa largo e recua sem deixar as bolinhas para trás.';
export const opcoes = { camera: [0, -6.6, 5.2], alvo: [0, -0.1, 0.25] };

export const DIFICIL = 1.55, RODADAS = 40;
const W2 = 9, FORCA = 6, H = 0.02;

/** Fração dos empurrões em que o controle [kp, kd] mantém o pêndulo em pé por 3 s. */
export function aguenta([kp, kd], empurroes) {
  let vivos = 0;
  for (const e of empurroes) {
    let a = 0, w = e, k = 0;
    for (; k < 150 && Math.abs(a) < 0.6; k++) { w += (W2 * a + limitar(-kp * a - kd * w, -FORCA, FORCA)) * H; a += w * H; }
    vivos += Math.abs(a) < 0.6;
  }
  return vivos / empurroes.length;
}
/** O treino do capítulo 8.15: sorteia 40 tentativas, guarda as 8 melhores e repete em volta delas. */
export class Treino {
  constructor(comCurriculo, semente) { Object.assign(this, { comCurriculo, s: sorteador(semente), centro: [0, 0], largura: [1.5, 1.5], nivel: comCurriculo ? 0.1 : DIFICIL, rodada: 0, tentativas: [], notas: [] }); }
  passo() {
    const { s } = this, empurroes = Array.from({ length: 6 }, () => this.nivel * (s.uniforme() < 0.5 ? -1 : 1) * s.uniforme(0.7, 1));
    this.tentativas = Array.from({ length: 40 }, () => [0, 1].map((i) => this.centro[i] + this.largura[i] * s.normal()));
    this.notas = this.tentativas.map((t) => aguenta(t, empurroes));
    if (Math.max(...this.notas) > Math.min(...this.notas)) { // todas iguais: não há o que comparar
      const melhores = this.tentativas.map((t, i) => [this.notas[i] + 1e-6 * s.uniforme(), t]).sort((a, b) => b[0] - a[0]).slice(0, 8).map(([, t]) => t);
      for (const i of [0, 1]) {
        const m = melhores.reduce((c, t) => c + t[i], 0) / 8;
        this.centro[i] = m; this.largura[i] = Math.sqrt(melhores.reduce((c, t) => c + (t[i] - m) ** 2, 0) / 8) + 0.25;
      }
    }
    const sucesso = aguenta(this.centro, [0.7, 0.8, 0.9, 1].map((f) => f * this.nivel));
    if (this.comCurriculo) this.nivel = limitar(this.nivel * (sucesso > 0.8 ? 1.15 : sucesso < 0.5 ? 0.9 : 1), 0.1, DIFICIL);
    this.rodada++;
  }
  prova() { return aguenta(this.centro, [-1, -0.85, 0.85, 1].map((f) => f * DIFICIL)); }
}

export default function (p) {
  const { COR } = p, N = 33, KP = [-5, 19], KD = [-4, 20], L = 1.35, ALT = 1.15;
  const lados = [[-1.75, false, 'direto no difícil', COR.laranja], [1.75, true, 'com currículo', COR.turquesa]].map(([x0, com, nome, cor]) => {
    const X = (k) => x0 - L + (2 * L * (limitar(k, ...KP) - KP[0])) / (KP[1] - KP[0]), Y = (k) => -L + (2 * L * (limitar(k, ...KD) - KD[0])) / (KD[1] - KD[0]);
    const morro = superficie(p, { nx: N, ny: N, x: [x0 - L, x0 + L], y: [-L, L] });
    p.rotulo(nome, [x0, L, 1.6], cor); p.rotulo('ganho do ângulo', [x0, -L - 0.25, 0], COR.apagado);
    const placa = p.rotulo('', [x0, -L - 0.6, 0], COR.claro);
    return { com, X, Y, morro, placa, bolas: nuvem(p, 40, COR.amarelo, 0.05), centro: p.bola(0.09, cor), desenhado: 0 };
  });
  p.rotulo('ganho da taxa', [0, 0.6, 0], COR.apagado);

  const ritmo = p.faixa('Rodadas por segundo', { min: 1, max: 10, passo: 1, valor: 3 });
  p.botao('Outro sorteio', () => { semente++; p.recomecar(); }, { destaque: true });
  const lr = p.leitura('Rodada'), provas = [p.leitura('Prova difícil: direto'), p.leitura('Prova difícil: com currículo')];

  let semente = 0, espera;
  const altura = (t, nivel) => aguenta(t, [0.7, 0.8, 0.9, 1].map((f) => f * nivel)); // o pêndulo é simétrico: um lado basta
  const pintar = (l) => {
    const { treino: t, X, Y } = l;
    if (l.desenhado !== t.nivel) {
      l.desenhado = t.nivel;
      l.morro.atualizar((i, j) => { const n = altura([KP[0] + ((KP[1] - KP[0]) * i) / (N - 1), KD[0] + ((KD[1] - KD[0]) * j) / (N - 1)], t.nivel); return [n * ALT, n * 0.5]; });
    }
    l.bolas.mostrar(t.tentativas.map((q) => [X(q[0]), Y(q[1]), altura(q, t.nivel) * ALT + 0.06]));
    l.centro.position.set(X(t.centro[0]), Y(t.centro[1]), altura(t.centro, t.nivel) * ALT + 0.1);
    l.placa.texto(`empurrão: ${br(t.nivel, 2)} rad/s`);
  };
  p.inicio(() => { espera = 1; for (const l of lados) { l.treino = new Treino(l.com, semente); l.desenhado = 0; pintar(l); } });
  p.quadro((_, dt) => {
    espera -= dt;
    if (espera < 0 && lados[0].treino.rodada < RODADAS) { espera = 1 / ritmo.valor; for (const l of lados) { l.treino.passo(); pintar(l); } }
    lr(`${lados[0].treino.rodada} de ${RODADAS}`);
    lados.forEach((l, i) => { const n = l.treino.prova(); provas[i](`${br(100 * n, 0)}%${n > 0.99 ? ' · passou' : ''}`); });
  });
}
