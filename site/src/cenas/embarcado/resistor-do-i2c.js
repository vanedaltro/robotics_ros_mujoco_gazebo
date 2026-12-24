import { br } from '../palco.js';
import { grafico } from '../fisica/_comum.js';

export const descricao = 'A tensão da linha SDA no tempo. Ela cai rápido, quando uma peça puxa para zero, e sobe em curva, quando só o resistor puxa. Com resistor grande a curva não chega ao nível alto antes de o relógio trocar.';
export const dica = 'Comece no 4,7 kΩ, a 400 kHz, e acrescente fio. Depois baixe o resistor até a leitura passar. Em 45 kΩ está o pull-up de dentro do chip.';
export const opcoes = { plano: true, altura: 4.3, alvo: [0, 0, 0.05], proporcao: 1.7 };
export const estatica = true;

const VALORES = [1, 1.5, 2.2, 3.3, 4.7, 6.8, 10, 22, 45], VCC = 3.3;

export default function (p) {
  const { COR } = p;
  let hz = 400;
  const em = grafico(p, { canto: [-3.05, 0, -1.5], largura: 6.2, altura: 3, xs: [0, 4], ys: [0, 3.6], nomes: ['4 bits do relógio', 'SDA, em volts'], titulo: 0 });
  for (const [f, t] of [[0.7, '70%: isto é 1'], [0.3, '30%: isto é 0']]) { p.linha([em(0, f * VCC), em(4, f * VCC)], COR.laranja, 1.5, { tracejada: true }); const r = p.rotulo(t, em(4, f * VCC), COR.laranja); r.center.set(1, 1.15); }
  const ideal = p.linha([], COR.risco, 2), linha = p.linha([], COR.turquesa, 4);
  const res = p.faixa('Pull-up', { min: 0, max: VALORES.length - 1, passo: 1, valor: 4, aoMudar: mostrar }), cap = p.faixa('Fios e peças', { min: 20, max: 400, passo: 10, valor: 100, unidade: 'pF', aoMudar: mostrar });
  const troca = p.botao('Baixar para 100 kHz', () => { hz = hz === 400 ? 100 : 400; troca.textContent = hz === 400 ? 'Baixar para 100 kHz' : 'Subir para 400 kHz'; mostrar(); }, { destaque: true });
  const ls = p.leitura('Subida'), ll = p.leitura('A norma aceita'), lr = p.leitura('Resultado'), li = p.leitura('Corrente no 0');
  const saida = p.painel.querySelector('output'), BITS = [1, 0, 1, 1];
  function mostrar() {
    const kohm = VALORES[res.valor], tau = kohm * cap.valor * 1e-3, periodo = 1e6 / hz / 1e3 * 1e3; // µs e ns
    const Tns = 1e6 / hz, tns = tau * 1e3, subida = 0.8473 * tns, limite = hz === 400 ? 300 : 1000, bom = subida <= limite, i = (VCC - 0.4) / kohm;
    saida.textContent = `${br(kohm, kohm % 1 ? 1 : 0)} kΩ`;
    const pontos = [], certo = []; let v = 0;
    for (let k = 0; k < 4 * 80; k++) {
      const u = k / 80, alvo = BITS[Math.floor(u)] * VCC, t = alvo > v ? tns : 25; // quem puxa para zero é um transistor: rápido
      v += (alvo - v) * (1 - Math.exp(-Tns / 80 / t)); pontos.push(em(u, v));
    }
    BITS.forEach((b, j) => certo.push(em(j, b * VCC), em(j + 1, b * VCC)));
    linha.pontos(pontos); ideal.pontos(certo); linha.material.color.set(bom ? COR.turquesa : COR.vermelho);
    ls(`${br(subida, 0)} ns`); ll(`${limite} ns`); lr(!bom ? 'sobe devagar demais' : i > 3 ? 'puxa corrente demais' : 'dentro da norma'); li(`${br(i, 1)} mA`);
    p.desenhar();
  }
  mostrar();
}
