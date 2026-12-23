import { br, rk4 } from '../palco.js';
import { grafico } from './_comum.js';

export const descricao = 'Um motor elétrico com um disco no eixo. Um freio segura o eixo quando você manda. O gráfico mostra a corrente e a rotação ao longo do tempo.';
export const dica = 'Segure o eixo e veja a corrente subir para 6 A: sem rotação, não há contra-tensão. Solte e ela cai, mesmo com o motor trabalhando mais rápido. No gráfico, cada curva tem a sua escala.';
export const opcoes = { camera: [-0.1, -5.2, 1.7], alvo: [-0.05, 0, 0.78] };

const R = 2, L = 0.05, K = 0.1, J = 0.01, B = 0.02, JANELA = 4; // o motor do capítulo, em SI; janela em s

export default function (p) {
  const { COR } = p;
  p.piso(8, 16);
  const carcaca = p.roda(0.42, 0.9, COR.risco); carcaca.position.set(-1.45, 0.45, 0.75);
  const pe = p.caixote(0.6, 0.8, 0.35, COR.risco); pe.position.set(-1.45, 0.45, 0.17);
  const disco = p.roda(0.55, 0.12, COR.turquesa); disco.position.set(-1.45, -0.25, 0.75);
  const risca = p.caixote(0.09, 0.14, 0.5, COR.claro); risca.position.z = 0.28; disco.add(risca);
  const sapatas = [-1, 1].map((lado) => ({ lado, o: p.caixote(0.16, 0.2, 0.5, COR.laranja) }));

  const em = grafico(p, { canto: [-0.25, 0, 0.1], largura: 2.5, altura: 1.4, xs: [0, JANELA], ys: [0, 30], nomes: ['tempo', ''] });
  const curvaI = p.linha([], COR.laranja, 3.5), curvaW = p.linha([], COR.turquesa, 3.5);
  const nomeI = p.rotulo('corrente', [0, 0, 0], COR.laranja), nomeW = p.rotulo('rotação', [0, 0, 0], COR.turquesa);

  const tensao = p.faixa('Tensão', { min: 0, max: 12, passo: 0.5, valor: 12, unidade: 'V' });
  let preso = false, x, trilha, t, n, giro;
  const chave = p.botao('Segurar o eixo', () => { preso = !preso; rotular(); }, { destaque: true });
  const rotular = () => { chave.textContent = preso ? 'Soltar o eixo' : 'Segurar o eixo'; };
  const lerI = p.leitura('Corrente'), lerW = p.leitura('Rotação'), lerQ = p.leitura('Calor no fio');

  p.inicio(() => { x = [0, 0]; trilha = []; t = n = giro = 0; preso = false; rotular(); });
  p.fisica(0.001, (h) => {
    if (preso) x[1] = 0;
    x = rk4(([i, w]) => [(tensao.valor - R * i - K * w) / L, preso ? 0 : (K * i - B * w) / J], x, h);
    giro += x[1] * h; t += h;
    if (n++ % 20 === 0) { trilha.push([t, ...x]); if (trilha[0][0] < t - JANELA) trilha.shift(); }
  });
  p.quadro(() => {
    const [i, w] = x, inicio = Math.max(0, t - JANELA);
    disco.rotation.y = giro;
    for (const { lado, o } of sapatas) o.position.set(-1.45 + lado * (preso ? 0.63 : 0.85), -0.25, 0.75);
    // Duas escalas no mesmo quadro: 6 A e 24 rad/s ficam na mesma altura.
    curvaI.pontos(trilha.map(([s, a]) => em(s - inicio, a * 4))); curvaW.pontos(trilha.map(([s, , b]) => em(s - inicio, b)));
    const fim = t - inicio, junto = Math.abs(i * 4 - w) < 4;
    nomeI.position.set(...em(fim, i * 4 + 2.2)); nomeW.position.set(...em(fim, junto ? Math.min(w, i * 4) - 3 : w + 2.2));
    lerI(`${br(i, 2)} A`); lerW(`${br(w, 1)} rad/s`); lerQ(`${br(R * i * i, 0)} W`);
  });
}
