import { br } from '../palco.js';
import { bits, etiqueta, hexa } from './_comum.js';

export const descricao = 'As linhas SCL e SDA de uma leitura I2C, bit a bit. Turquesa é o ESP32 falando e laranja é o sensor. Primeiro vai o endereço, depois o registrador, e o sensor responde o próprio nome. Com o endereço errado ninguém responde.';
export const dica = 'Acompanhe quem está falando pela cor. Depois mude o endereço para 0x69: a linha sobe sozinha, ninguém confirma e a leitura vira 0xFF.';
export const opcoes = { plano: true, altura: 4.5, alvo: [0, 0, 0], proporcao: 1.85 };

const SENSOR = 0x68, NOME = 0x68, POR_LINHA = 20, L = 0.335, FALA = 7; // bits por segundo na tela

/** Lista de bits na ordem do fio: { b, quem, papel }. */
export function roteiro(endereco) {
  const existe = endereco === SENSOR, lista = [], byte = (v, quem, nome) => bits(v).forEach((b, i) => lista.push({ b, quem, nome, i }));
  const confirma = (quem, b) => lista.push({ b, quem, nome: 'ack' });
  lista.push({ b: 0, quem: 'esp', nome: 'inicio' });
  byte(endereco << 1, 'esp', 'endereço + 0'); confirma(existe ? 'sensor' : 'solta', existe ? 0 : 1);
  if (existe) {
    byte(0x75, 'esp', 'registrador'); confirma('sensor', 0);
    lista.push({ b: 0, quem: 'esp', nome: 'inicio' });
    byte((endereco << 1) | 1, 'esp', 'endereço + 1'); confirma('sensor', 0);
    byte(NOME, 'sensor', 'resposta'); confirma('solta', 1);
  }
  lista.push({ b: 1, quem: 'esp', nome: 'fim' });
  return lista;
}

export default function (p) {
  const { COR } = p, COR_DE = { esp: COR.turquesa, sensor: COR.laranja, solta: COR.vermelho };
  const linhas = [1.35, -0.95], x = (k) => -3.25 + L * (k % POR_LINHA), zs = (k) => linhas[Math.floor(k / POR_LINHA)], MAX = 40;
  const clk = Array.from({ length: MAX }, () => p.linha([], COR.risco, 2)), dado = Array.from({ length: MAX }, () => p.linha([], COR.turquesa, 4)), algarismo = Array.from({ length: MAX }, () => p.rotulo('', [0, 0, -9]));
  const nomes = Array.from({ length: 6 }, () => p.rotulo('', [0, 0, -9])), agulha = p.linha([], COR.claro, 2);
  for (const z of linhas) { etiqueta(p, 'SCL', [-4, 0, z + 0.42], COR.apagado); etiqueta(p, 'SDA', [-4, 0, z - 0.32], COR.apagado); }
  const endereco = p.faixa('Endereço chamado', { min: 0x66, max: 0x6a, passo: 1, valor: SENSOR, aoMudar: () => p.recomecar() }), saida = p.painel.querySelector('output');
  const lq = p.leitura('Quem fala'), lo = p.leitura('O que é'), lr = p.leitura('O programa recebe');
  let lista;
  p.inicio(() => {
    saida.textContent = hexa(endereco.valor); lista = roteiro(endereco.valor); let n = 0;
    nomes.forEach((r) => { r.visible = false; });
    lista.forEach((q, k) => { if (q.i !== 0) return; const r = nomes[n++], corte = Math.floor(k / POR_LINHA) !== Math.floor((k + 7) / POR_LINHA); r.visible = true; r.texto(`${q.nome} ${hexa(lista.slice(k, k + 8).reduce((v, w) => 2 * v + w.b, 0))}`); r.element.style.color = q.quem === 'esp' ? '#2ec4b6' : '#ff9f1c'; r.position.set(corte ? x(k + 7) : x(k) + 4 * L, 0, corte ? zs(k + 7) + 0.92 : zs(k) + 0.92); });
  });
  p.quadro((t) => {
    saida.textContent = hexa(endereco.valor);
    const total = lista.length, ate = Math.min(total, p.tocando || t > 0 ? t * FALA : total), k = Math.min(total - 1, Math.floor(ate)), fim = ate >= total;
    for (let i = 0; i < MAX; i++) {
      const q = lista[i], vivo = q && i <= ate - 0.01; algarismo[i].visible = false;
      if (!vivo) { clk[i].pontos([]); dado[i].pontos([]); continue; }
      const a = x(i), z = zs(i), c = z + 0.25, d = z - 0.5, h = 0.36, antes = i && i % POR_LINHA ? lista[i - 1].b : 1, especial = q.nome === 'inicio' || q.nome === 'fim';
      clk[i].pontos(especial ? [[a, 0, c + h], [a + L, 0, c + h]] : [[a, 0, c], [a + L * 0.3, 0, c], [a + L * 0.3, 0, c + h], [a + L * 0.75, 0, c + h], [a + L * 0.75, 0, c], [a + L, 0, c]]);
      dado[i].pontos(q.nome === 'inicio' ? [[a, 0, d + h], [a + L / 2, 0, d + h], [a + L / 2, 0, d], [a + L, 0, d]] : q.nome === 'fim' ? [[a, 0, d], [a + L / 2, 0, d], [a + L / 2, 0, d + h], [a + L, 0, d + h]] : [[a, 0, d + antes * h], [a, 0, d + q.b * h], [a + L, 0, d + q.b * h]]);
      dado[i].material.color.set(COR_DE[q.quem]);
      if (!especial) { algarismo[i].visible = true; algarismo[i].texto(`${q.b}`); algarismo[i].position.set(a + L / 2, 0, d - 0.24); algarismo[i].element.style.color = q.quem === 'esp' ? '#2ec4b6' : q.quem === 'sensor' ? '#ff9f1c' : '#ef5b5b'; }
    }
    const xa = x(k) + (ate - k) * L; agulha.pontos(fim ? [] : [[xa, 0, zs(k) - 0.55], [xa, 0, zs(k) + 0.65]]);
    const q = lista[k], existe = endereco.valor === SENSOR;
    lq(fim ? 'ninguém' : { esp: 'ESP32', sensor: 'sensor', solta: 'ninguém: linha em 1' }[q.quem]);
    lo(fim ? 'fim da conversa' : q.nome === 'inicio' ? 'início' : q.nome === 'ack' ? (q.b ? (existe ? 'chega, obrigado' : 'ninguém confirmou') : 'confirmação') : q.nome);
    lr(!fim ? '…' : existe ? `${hexa(NOME)}: é a IMU` : '0xFF: não é resposta');
  });
}
