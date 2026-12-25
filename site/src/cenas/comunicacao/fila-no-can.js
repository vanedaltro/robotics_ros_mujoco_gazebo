import { br } from '../palco.js';
import { etiqueta } from '../embarcado/_comum.js';

export const descricao = 'Linha do tempo de uma rede CAN com vários motores. A cada ciclo, cada motor recebe um comando e devolve uma resposta. As barras são as mensagens, uma de cada vez. As vermelhas terminaram depois que o ciclo delas já tinha acabado.';
export const dica = 'Comece com 3 motores a 1000 Hz. Ponha o quarto e veja o atraso crescer ciclo após ciclo. Depois baixe a frequência.';
export const opcoes = { plano: true, altura: 3.4, alvo: [0, 0, 0], proporcao: 1.7 };
export const estatica = true;

const MSG = 0.135, CICLOS = 4, MAX = 2 * 12 * CICLOS; // ms por mensagem de 8 bytes, no pior caso, a 1 Mbit/s

export default function (p) {
  const { COR } = p, barras = Array.from({ length: MAX }, () => p.linha([], COR.turquesa, 9)), riscos = Array.from({ length: CICLOS + 1 }, () => p.linha([], COR.apagado, 1.5, { tracejada: true })), nomes = Array.from({ length: CICLOS }, () => p.rotulo('', [0, 0, 0], COR.apagado)), Z = (c) => 0.95 - 0.55 * c;
  for (let c = 0; c < CICLOS; c++) etiqueta(p, `ciclo ${c + 1}`, [-2.9, 0, Z(c)], COR.apagado);
  const m = p.faixa('Motores na rede', { min: 1, max: 12, passo: 1, valor: 3, aoMudar: mostrar }), f = p.faixa('Frequência do controle', { min: 100, max: 1000, passo: 50, valor: 1000, unidade: 'Hz', aoMudar: mostrar }), lu = p.leitura('Uso da rede'), la = p.leitura('Última resposta do ciclo 4'), lv = p.leitura('Situação');
  function mostrar() {
    const T = 1000 / f.valor, fim = CICLOS * T, x = (t) => -1.95 + (4.85 * t) / (fim * 1.12), n = 2 * m.valor; let livre = 0, ultimo = 0; barras.forEach((b) => b.pontos([]));
    for (let c = 0; c < CICLOS; c++) for (let k = 0; k < n; k++) { const ini = Math.max(livre, c * T), ate = ini + MSG; livre = ate; ultimo = ate - c * T; const b = barras[c * n + k], folga = 0.12 * MSG; if (ini < fim * 1.12) b.pontos([[x(ini + folga), 0, Z(c)], [x(Math.min(ate - folga, fim * 1.12)), 0, Z(c)]]); b.material.color.set(ate > (c + 1) * T + 1e-9 ? COR.vermelho : k % 2 ? COR.laranja : COR.turquesa); }
    riscos.forEach((r, c) => r.pontos([[x(c * T), 0.2, 1.3], [x(c * T), 0.2, -1.0]])); nomes.forEach((r, c) => { r.texto(`${br(c * T, T < 10 ? 1 : 0)} ms`); r.position.set(x(c * T), 0, -1.2); });
    const uso = (100 * n * MSG) / T; lu(`${br(uso, 0)}%`); la(`${br(ultimo, 2)} ms, de ${br(T, 2)} ms`); lv(uso > 100 ? 'não cabe: atrasa sem parar' : uso > 80 ? 'no limite' : 'cabe com folga'); p.desenhar();
  }
  mostrar();
}
