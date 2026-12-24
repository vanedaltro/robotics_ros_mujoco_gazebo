import { br } from '../palco.js';
import { etiqueta } from './_comum.js';

export const descricao = 'Três faixas de tempo: a foto viajando pela USB, a rede calculando e a caixa chegando na tela. Primeiro a USB espera a resposta para mandar outra foto. Com a fila, a próxima foto viaja enquanto a rede calcula a anterior.';
export const dica = 'Comece esperando a resposta e veja os buracos nas faixas. Ligue a fila: a rede não para mais, mas cada foto espera um pouco para ser vista.';
export const opcoes = { plano: true, altura: 4.4, alvo: [0, 0, 0], proporcao: 1.8 };

// ms. A viagem são 12.296 bytes a 921.600 bits por segundo, com 10 bits por byte. A rede e o resto foram medidos.
const VIAGEM = (12296 * 10 * 1000) / 921600, REDE = 213, RESTO = 25, TROCA = 4;
const JANELA = 1600, X = (ms) => -2.75 + (6.1 * ms) / JANELA, FAIXAS = { usb: 1.1, rede: 0.2, tela: -0.7 };

/** Quando cada foto viaja, é calculada e aparece. */
export function agenda(fila, ate) {
  const fotos = []; let usb = 0, livre = 0;
  while (usb < ate) {
    const chega = usb + VIAGEM, comeca = Math.max(chega, livre), termina = comeca + REDE + (fila ? TROCA : 0), aparece = termina + (fila ? 0 : RESTO);
    fotos.push({ sai: usb, chega, comeca, termina, aparece });
    livre = termina;
    // Na fila, a próxima sai quando esta começa a ser calculada: cabe uma foto de espera na placa.
    usb = fila ? Math.max(chega, comeca) : aparece;
  }
  return fotos;
}

export default function (p) {
  const { COR } = p, cores = [COR.turquesa, COR.laranja, COR.azul];
  Object.entries({ usb: 'USB', rede: 'rede', tela: 'tela' }).forEach(([k, n]) => { etiqueta(p, n, [-3.5, 0, FAIXAS[k]], COR.claro); p.linha([[X(0), 0.5, FAIXAS[k] - 0.34], [X(JANELA), 0.5, FAIXAS[k] - 0.34]], COR.risco, 2); });
  for (let t = 0; t <= JANELA; t += 400) p.rotulo(`${br(t / 1000, 1)} s`, [X(t), 0, -1.35], COR.apagado);
  const novo = () => Array.from({ length: 12 }, () => p.caixote(1, 0.01, 0.6, COR.turquesa)), blocos = { usb: novo(), rede: novo(), tela: novo() }, agulha = p.linha([], COR.claro, 2);
  let fila = false, fotos;
  const b = p.botao('Mandar a próxima antes', () => { fila = !fila; b.textContent = fila ? 'Esperar a resposta' : 'Mandar a próxima antes'; p.recomecar(); }, { destaque: true });
  const lf = p.leitura('Fotos por segundo'), la = p.leitura('Da foto à caixa'), lp = p.leitura('A rede fica parada');
  p.inicio(() => {
    fotos = agenda(fila, 6000); const [u, v] = fotos.slice(-2), ciclo = v.aparece - u.aparece;
    lf(br(1000 / ciclo, 1)); la(`${br(v.aparece - v.sai, 0)} ms`); lp(`${br(100 * Math.max(0, 1 - (REDE + (fila ? TROCA : 0)) / ciclo), 0)}% do tempo`);
  });
  p.quadro((t) => {
    const agora = (t * 400) % (JANELA + 300); // 0,4 s da placa por segundo de tela
    const por = (faixa, i, de, ate) => { const m = blocos[faixa][i], fim = Math.min(ate, agora, JANELA); m.visible = fim > de; if (!m.visible) return; m.scale.x = Math.max(0.005, X(fim) - X(de) - 0.02); m.position.set((X(de) + X(fim)) / 2, 0, FAIXAS[faixa]); m.material.color.setHex(cores[i % 3]); };
    for (let i = 0; i < 12; i++) { const f = fotos[i], g = fotos[i + 1]; por('usb', i, f.sai, f.chega); por('rede', i, f.comeca, f.termina); por('tela', i, f.aparece, g.aparece); }
    const x = X(Math.min(agora, JANELA)); agulha.pontos([[x, -0.2, -1.1], [x, -0.2, 1.55]]);
  });
}
