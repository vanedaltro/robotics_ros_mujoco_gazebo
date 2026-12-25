import { bits, etiqueta, onda } from '../embarcado/_comum.js';
import { placa } from './_placas.js';

export const descricao = 'Um sensor I2C interrompido no meio de um byte. A placa acesa é o bit que ele está mostrando. Enquanto for zero, o fio SDA fica preso. Cada pulso no relógio faz o sensor passar para o próximo bit, até soltar.';
export const dica = 'Dê pulsos até o fio soltar. Depois mude o byte para 0x00 e o reinício para o bit 1: é o pior caso.';
export const opcoes = { plano: true, altura: 3.7, alvo: [0, 0, 0], proporcao: 1.7 };
export const estatica = true;

const X = (k) => -2.3 + 0.56 * k;

export default function (p) {
  const { COR } = p, tiles = Array.from({ length: 9 }, (_, k) => placa(p, X(k) + 0.28, 1.0, 0.5, 0.42)); p.rotulo('o byte que o sensor estava mandando', [0.2, 0, 1.5], COR.apagado); p.rotulo('ACK', [X(8) + 0.28, 0, 0.62], COR.apagado);
  etiqueta(p, 'SCL', [-2.95, 0, -0.05], COR.turquesa); etiqueta(p, 'SDA', [-2.95, 0, -0.95], COR.laranja);
  const scl = p.linha([], COR.turquesa, 3), sda = p.linha([], COR.laranja, 4); let b, dados, n;
  p.botao('Dar um pulso no relógio', () => { if (preso()) n++; mostrar(); }, { destaque: true });
  const byte = p.escolha('Byte', [['16', '0x10'], ['0', '0x00'], ['104', '0x68']], { aoMudar: zera }), onde = p.faixa('O reinício pegou no bit', { min: 1, max: 8, passo: 1, valor: 5, aoMudar: zera });
  const ls = p.leitura('Fio SDA'), ln = p.leitura('Pulsos dados'), lp = p.leitura('O ESP32');
  const nivel = (k) => (k >= 8 ? 1 : dados[k]), preso = () => nivel(b + n) === 0;
  function zera() { b = onde.valor - 1; dados = bits(Number(byte.valor)); n = 0; mostrar(); }
  function mostrar() {
    const agora = b + n, livre = !preso(); tiles.forEach((t, k) => t.pintar(k === 8 ? 'solta' : `${dados[k]}`, k === agora ? (livre ? COR.turquesa : COR.vermelho) : k < b ? COR.apagado : null));
    const s = [[0, 1]], d = [[0, nivel(b)]]; for (let k = 0; k < n; k++) { s.push([k + 0.3, 0], [k + 0.8, 1]); d.push([k + 0.35, nivel(b + k + 1)]); }
    const x = (t) => -2.3 + 0.56 * t; scl.pontos(onda(s, n + 1, x, (v) => -0.25 + 0.42 * v)); sda.pontos(onda(d, n + 1, x, (v) => -1.15 + 0.42 * v)); sda.material.color.set(livre ? COR.turquesa : COR.laranja);
    ls(livre ? 'solto, em 1' : 'preso em 0'); ln(`${n}`); lp(livre ? 'pode começar de novo' : 'acha que alguém está falando'); p.desenhar();
  }
  zera();
}
