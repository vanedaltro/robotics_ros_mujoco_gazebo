import { br } from '../palco.js';
import { hex2, placa } from './_placas.js';

export const descricao = 'Bytes chegam em fila pelo fio e o receptor lê um por vez. A cor mostra o que ele entendeu: marca, tipo, tamanho, conteúdo ou CRC. Se a conferência falha, a mensagem inteira vai para o lixo.';
export const dica = 'Estrague um byte do conteúdo: some uma mensagem. Estrague o tamanho: ele espera bytes demais e engole também a seguinte.';
export const opcoes = { plano: true, altura: 3.3, alvo: [0, 0, 0], proporcao: 1.8 };

const L = 0.52, N = 16, LE = -0.9, VEL = 2.6; // passo, ladrilhos, x do leitor, bytes por segundo
const crc16 = (c, b) => { c ^= b << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff; return c; };
const NOMES = ['procura a marca', 'segunda marca', 'tipo', 'tamanho', 'conteúdo', 'CRC', 'CRC'];

export default function (p) {
  const { COR } = p, tiles = Array.from({ length: N }, () => placa(p, 0, 0, 0.46, 0.46)), CORES = [COR.claro, COR.claro, COR.azul, COR.amarelo, COR.turquesa, COR.laranja, COR.laranja];
  p.linha([[-3.4, 0.3, 0.62], [3.4, 0.3, 0.62]], COR.risco, 3); p.linha([[LE, -0.2, 1.05], [LE, -0.2, 0.2]], COR.claro, 2); p.rotulo('o receptor lê aqui', [LE, 0, 1.25]);
  const juntos = Array.from({ length: 8 }, (_, k) => placa(p, -1.85 + 0.52 * k, -0.65, 0.46, 0.4)), veredito = p.rotulo('', [0, 0, -1.2]);
  let fila, passo, estado, tam, lidos, crc, boas, ruins, atual, ultima, estraga, texto;
  p.botao('Estragar o conteúdo', () => { estraga = 'c'; }, { destaque: true }); p.botao('Estragar o tamanho', () => { estraga = 't'; });
  const le = p.leitura('O receptor está em'), lv = p.leitura('Última velocidade aceita'), lb = p.leitura('Mensagens boas'), lr = p.leitura('Jogadas fora'); let valor;
  function gera() { valor = (valor + 7) % 90; const d = [valor + 10, 0], q = [2, 2, ...d], c = q.reduce(crc16, 0xffff); [0xa5, 0x5a, ...q, c >> 8, c & 255].forEach((v, i) => fila.push({ v, papel: i, lido: null, ruim: false })); }
  p.inicio(() => { fila = []; valor = 40; passo = 0; estado = 0; tam = lidos = boas = ruins = 0; crc = 0xffff; atual = []; ultima = null; estraga = null; texto = null; while (fila.length < 24) gera(); });
  function recebe(q) {
    if (estraga && q.papel === (estraga === 't' ? 3 : 4)) { q.v ^= estraga === 't' ? 8 : 64; q.ruim = true; estraga = null; }
    if (estado === 0 && q.v === 0xa5) atual = []; if (estado >= 2) crc = crc16(crc, q.v); q.lido = estado; atual.push(q);
    if (estado === 0) estado = q.v === 0xa5 ? 1 : 0; else if (estado === 1) { crc = 0xffff; estado = q.v === 0x5a ? 2 : 0; } else if (estado === 2) estado = 3; else if (estado === 3) { tam = q.v; lidos = 0; estado = tam ? 4 : 5; } else if (estado === 4) { if (++lidos === tam) estado = 5; } else if (estado === 5) estado = 6;
    else { estado = 0; if (crc === 0) { boas++; ultima = atual[4].v / 100; texto = ['conta fechou: obedece', COR.turquesa]; } else { ruins++; texto = ['conta não fechou: lixo', COR.vermelho]; } }
  }
  p.fisica(0.01, (h) => { const antes = Math.floor(passo); passo += VEL * h; if (Math.floor(passo) > antes) { recebe(fila[7]); fila.shift(); while (fila.length < 24) gera(); } });
  p.quadro(() => {
    const f = passo - Math.floor(passo); // fila[7] é o próximo a ser lido
    tiles.forEach((t, k) => { const q = fila[k], x = LE + (k - 6 - f) * L; t.mover(x, 0.62); t.ver(x > -3.3 && x < 3.3); t.pintar(hex2(q.v), q.ruim ? COR.vermelho : q.lido === null ? null : CORES[q.lido]); });
    const mostra = atual.slice(-8); juntos.forEach((j, k) => { const q = mostra[k]; j.pintar(q ? hex2(q.v) : '', q ? (q.ruim ? COR.vermelho : CORES[q.lido]) : null); });
    veredito.visible = !!texto; if (texto) { veredito.texto(texto[0]); veredito.element.style.color = `#${new p.THREE.Color(texto[1]).getHexString()}`; }
    le(NOMES[estado]); lv(ultima === null ? 'nenhuma' : `${br(ultima, 2)} m/s`); lb(`${boas}`); lr(`${ruins}`);
  });
}
