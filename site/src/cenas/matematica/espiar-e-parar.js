import { br } from '../palco.js';
import { amostrar } from './_comum.js';

export const descricao = 'Muitos testes entre dois robôs iguais. Cada linha é a diferença entre as taxas de queda ao longo dos ensaios. Um funil marca o que pareceria uma vitória, e a linha que sai dele em uma espiada para ali, em vermelho.';
export const dica = 'Os robôs são idênticos: toda linha vermelha é uma vitória inventada. Espie menos vezes e o vermelho some, sem mudar nenhum robô.';
export const opcoes = { plano: true, altura: 5.6, alvo: [0, 0, 0] };
export const estatica = true;

const P = 0.3, COMECO = 20, FIM = 200, VISIVEIS = 40;
const X = (n) => -4 + (8 * (n - COMECO)) / (FIM - COMECO), Z = (d) => 6.6 * d;
const limite = (n) => 1.96 * Math.sqrt((2 * P * (1 - P)) / n);

export default function (p) {
  const { COR } = p;
  let s = 20260; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  p.linha([[X(20), 0, 0], [X(200), 0, 0]], COR.apagado, 1.5);
  for (const lado of [1, -1]) p.linha(amostrar(COMECO, FIM, 60, (n) => [X(n), -0.3, Z(lado * limite(n))]), COR.laranja, 4);
  p.rotulo('daqui para cima: "A é pior"', [1.9, 0, 2.1], COR.laranja); p.rotulo('daqui para baixo: "B é pior"', [1.9, 0, -2.1], COR.laranja);
  for (const n of [20, 50, 100, 150, 200]) { p.linha([[X(n), 0, -0.06], [X(n), 0, 0.06]], COR.apagado, 2); p.rotulo(String(n), [X(n), 0, -2.55]); }
  const linhas = Array.from({ length: VISIVEIS }, () => p.linha([], COR.turquesa, 1.5)), parou = Array.from({ length: VISIVEIS }, () => p.bola(0.07, COR.vermelho));

  const testes = [];
  const fazer = (quantos) => {
    for (let k = 0; k < quantos; k++) {
      const d = new Float32Array(FIM + 1); let a = 0, b = 0;
      for (let n = 1; n <= FIM; n++) { a += sorte() < P; b += sorte() < P; d[n] = (a - b) / n; }
      testes.push(d);
    }
  };
  fazer(400);
  const cada = p.faixa('Espiar a cada', { min: 5, max: 180, passo: 5, valor: 10, unidade: 'empurrões', aoMudar: atualizar });
  p.botao('Mais 400 experimentos', () => { fazer(400); atualizar(); });
  const total = p.leitura('Experimentos'), so = p.leitura('Alarme falso, olhando só no fim'), sempre = p.leitura('Alarme falso, espiando');

  function atualizar() {
    let noFim = 0, espiando = 0;
    testes.forEach((d, i) => {
      let para = 0;
      for (let n = COMECO; n <= FIM && !para; n = n === FIM ? FIM + 1 : Math.min(FIM, n + cada.valor)) if (Math.abs(d[n]) > limite(n)) para = n;
      noFim += Math.abs(d[FIM]) > limite(FIM); espiando += para > 0;
      const j = i - (testes.length - VISIVEIS);
      if (j < 0) return;
      const ate = para || FIM, l = linhas[j];
      l.pontos(amostrar(COMECO, ate, Math.max(1, ate - COMECO), (n) => [X(n), 0, Z(d[Math.round(n)])]));
      if (ate === COMECO) l.pontos([]);
      l.material.color.set(para ? COR.vermelho : COR.turquesa); l.material.linewidth = para ? 2.2 : 1.2;
      parou[j].visible = para > 0; parou[j].position.set(X(ate), -0.4, Z(d[ate]));
    });
    total(testes.length.toLocaleString('pt-BR')); so(`${br((100 * noFim) / testes.length, 1)}%`); sempre(`${br((100 * espiando) / testes.length, 1)}%`);
    p.desenhar();
  }
  atualizar();
}
