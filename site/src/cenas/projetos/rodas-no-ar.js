import { br, limitar } from '../palco.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'O robô de duas rodas em cima de um calço, com as rodas no ar. Ao lado, um gráfico mostra a velocidade que o programa lê em cada roda, com a pedida em tracejado.';
export const dica = 'Escolha um defeito e olhe três coisas: a roda, a leitura e o comando. Desligue a proteção e veja o que ela evitava.';
export const opcoes = { camera: [0.12, -0.68, 0.3], alvo: [0.15, 0, 0.115], proporcao: 1.45 };

const ALVO = 7.7, H = 0.02, LIMITE = 6; // rad/s (0,25 m/s), ciclo, volts
const K = [3.67, 3.3], TAU = 0.1, ATRITO = 0.5, KP = 0.14, KI = 1.4;
const NOME = ['', 'sem pulso', 'ao contrário'];

/** Uma roda com o motor, o encoder e o PI do capítulo. */
class Roda {
  constructor(ganho) { this.ganho = ganho; this.zerar(); }
  zerar() { Object.assign(this, { w: 0, angulo: 0, lido: 0, medida: 0, integral: 0, volts: 0 }); }
  fisica(h, ligada, invertido) {
    const u = ligada ? (invertido ? -this.volts : this.volts) : 0;
    if (this.w === 0 && Math.abs(u) < ATRITO) return;
    const novo = this.w + (h / TAU) * (this.ganho * (u - ATRITO * Math.sign(this.w || u)) - (ligada ? this.w : 0));
    this.w = this.w * novo < 0 ? 0 : novo; this.angulo += this.w * h;
  }
  controle(alvo, defeito) {
    const n = Math.floor((this.angulo / (2 * Math.PI)) * 1320); let c = n - this.lido; this.lido = n;
    if (defeito === 'solto') c = 0;
    if (defeito === 'trocado') c = -c;
    this.contagem = c; this.medida = (c * 2 * Math.PI) / 1320 / H;
    const erro = alvo - this.medida, livre = KP * erro + this.integral;
    this.volts = limitar(livre, -LIMITE, LIMITE);
    if (livre === this.volts || livre > this.volts !== erro > 0) this.integral += KI * erro * H;
  }
}

export default function (p) {
  const { COR, THREE } = p;
  p.piso(3, 60);
  const calco = p.caixote(0.09, 0.06, 0.07, COR.risco); calco.position.set(0.01, 0, 0.035);
  const base = p.caixote(0.2, 0.12, 0.012, COR.turquesa, { transparent: true }); base.position.set(0.02, 0, 0.076);
  const placa = p.caixote(0.055, 0.03, 0.012, COR.azul), pacote = p.caixote(0.07, 0.04, 0.022, COR.laranja), ponte = p.caixote(0.022, 0.03, 0.008, COR.vermelho);
  placa.position.set(0.075, 0, 0.09); pacote.position.set(-0.04, 0, 0.094); ponte.position.set(0.02, 0, 0.087);
  const rodas = [0.075, -0.075].map((y) => { const r = p.roda(0.0325, 0.02, COR.claro), m = p.caixote(0.056, 0.022, 0.008, COR.laranja); r.add(m); r.position.set(-0.03, y, 0.085); return r; });
  const em = grafico(p, { canto: [0.17, 0.02, 0.12], largura: 0.24, altura: 0.13, xs: [0, 3], ys: [-24, 24], nomes: ['3 s', 'rad/s'], titulo: 0 });
  p.linha([em(0, ALVO), em(3, ALVO)], COR.apagado, 2, { tracejada: true });
  const tracos = [COR.turquesa, COR.laranja].map((c) => p.linha([], c, 3)); p.rotulo('esquerda', [0.24, 0.02, 0.095], COR.turquesa); p.rotulo('direita', [0.24, 0.02, 0.055], COR.laranja);
  const defeito = p.escolha('Na roda esquerda', [['nada', 'tudo certo'], ['trocado', 'fios do encoder trocados'], ['motor', 'fios do motor trocados'], ['solto', 'fio do encoder solto']], { aoMudar: () => p.recomecar() });
  const guarda = p.escolha('Proteção do programa', [['sim', 'ligada'], ['nao', 'desligada']], { aoMudar: () => p.recomecar() });
  const lr = p.leitura('Roda de verdade'), ll = p.leitura('O programa lê'), lu = p.leitura('Comando'), lm = p.leitura('Modo');
  const R = K.map((k) => new Roda(k)); let t, falha, calada, contra, series, resto;
  p.inicio(() => { R.forEach((r) => r.zerar()); t = falha = calada = contra = resto = 0; series = [[], []]; tracos.forEach((l) => l.pontos([])); });
  p.fisica(0.001, (h) => {
    if (resto === 0 && !falha) {
      R.forEach((r, i) => r.controle(ALVO, i === 0 ? defeito.valor : 'nada'));
      const e = R[0]; calada = Math.abs(e.volts) > 3 && e.contagem === 0 ? calada + 1 : 0; contra = e.volts * e.medida < -2 ? contra + 1 : 0;
      if (guarda.valor === 'sim') falha = calada >= 15 ? 1 : contra >= 15 ? 2 : 0;
    } else if (resto === 0) R.forEach((r, i) => { r.controle(0, i === 0 ? defeito.valor : 'nada'); r.volts = 0; });
    if (resto === 0 && t <= 3) R.forEach((r, i) => series[i].push(em(t, r.medida)));
    resto = (resto + 1) % 20; t += h;
    R.forEach((r, i) => r.fisica(h, !falha, i === 0 && defeito.valor === 'motor'));
  });
  p.quadro(() => {
    rodas.forEach((r, i) => { r.rotation.y = R[i].angulo; }); tracos.forEach((l, i) => l.pontos(series[i]));
    lr(`${br(R[0].w, 1)} rad/s`); ll(`${br(R[0].medida, 1)} rad/s`); lu(`${br(falha ? 0 : R[0].volts, 1)} V`); lm(falha ? `falha: ${NOME[falha]}` : 'ligado');
  });
}
