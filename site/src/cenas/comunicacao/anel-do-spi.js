import { hexa } from '../embarcado/_comum.js';
import { placa } from './_placas.js';

export const descricao = 'Duas filas de oito bits, a do ESP32 em cima e a do sensor embaixo, ligadas em círculo. A cada batida do relógio, um bit de cada fila passa para a outra. Depois de oito batidas, os bytes trocaram de lugar.';
export const dica = 'Siga um bit laranja até ele chegar na fila de cima. Mude o byte que o ESP32 manda: o que ele recebe é sempre 0x47.';
export const opcoes = { plano: true, altura: 3.5, alvo: [0, 0, 0], proporcao: 1.75 };

const L = 0.58, Z = 0.75, SENSOR = 0x47, PAUSA = 1.6; // passo entre bits, altura das filas, s parado nas pontas

export default function (p) {
  const { COR } = p, ladrilhos = Array.from({ length: 16 }, () => placa(p, 0, 0, 0.48, 0.42)), R = 0.55 + 3.5 * L;
  p.rotulo('ESP32', [0, 0, Z + 0.48], COR.turquesa); p.rotulo('sensor (lido da direita para a esquerda)', [0, 0, -Z - 0.48], COR.laranja); p.rotulo('MOSI', [-R + 0.42, 0, 0], COR.apagado); p.rotulo('MISO', [R - 0.42, 0, 0], COR.apagado);
  p.seta([-R + 0.02, 0.2, 0.3], [-R + 0.02, 0.2, -0.3], COR.risco, 0.02); p.seta([R - 0.02, 0.2, -0.3], [R - 0.02, 0.2, 0.3], COR.risco, 0.02);
  const manda = p.faixa('Byte que o ESP32 manda', { min: 0, max: 255, passo: 1, valor: 0xf5, aoMudar: () => p.recomecar() }), lb = p.leitura('Batidas do relógio'), le = p.leitura('Na fila do ESP32'), ls = p.leitura('Na fila do sensor'); let bit;
  // Lugar s no círculo: 0 a 7 em cima, da direita para a esquerda; 8 a 15 embaixo, da esquerda para a direita.
  const lugar = (s) => { const q = ((s % 16) + 16) % 16, i = Math.floor(q), f = q - i, pos = (k) => (k % 16 < 8 ? [(3.5 - (k % 16)) * L, Z] : [((k % 16) - 11.5) * L, -Z]), [a, b] = [pos(i), pos(i + 1)]; if (i !== 7 && i !== 15) return [a[0] + (b[0] - a[0]) * f, a[1]]; const x = Math.sign(a[0]) * (3.5 * L + 0.55 * Math.sin(Math.PI * f)); return [x, a[1] + (b[1] - a[1]) * f]; };
  p.inicio(() => { const e = manda.valor; bit = Array.from({ length: 16 }, (_, k) => (k < 8 ? { b: (e >> k) & 1, esp: true } : { b: (SENSOR >> (k - 8)) & 1, esp: false })); });
  p.quadro((t) => {
    const ciclo = 8 * 0.7 + 2 * PAUSA, u = t % ciclo, bruto = Math.min(8, Math.max(0, (u - PAUSA) / 0.7)), n = Math.floor(bruto), f = bruto - n, s = n + (f < 0.35 ? 0 : (f - 0.35) / 0.65); // parado, depois desliza
    bit.forEach((q, k) => { const [x, z] = lugar(k + s); ladrilhos[k].mover(x, z); ladrilhos[k].pintar(`${q.b}`, q.esp ? COR.turquesa : COR.laranja); });
    const fila = (base) => bit.reduce((v, q, k) => { const l = (k + n) % 16; return l >= base && l < base + 8 ? v | (q.b << (l - base)) : v; }, 0); lb(`${n} de 8`); le(hexa(fila(0))); ls(hexa(fila(8)));
  });
}
