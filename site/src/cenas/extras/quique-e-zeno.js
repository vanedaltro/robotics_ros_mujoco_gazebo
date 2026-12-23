import { br } from '../palco.js';

export const descricao = 'Duas bolas quicam lado a lado, uma solta um pouco mais alto que a outra. Atrás delas, o gráfico da altura no tempo mostra as batidas se amontoando.';
export const dica = 'As batidas ficam cada vez mais próximas e todas cabem em um tempo finito: isso é Zeno. Repare que, logo depois da primeira batida, a bola que estava mais alta fica mais baixa. O tempo corre pela metade.';
export const opcoes = { camera: [0.6, -6, 1.8], alvo: [0.6, 0, 1.12] };

const G = 9.81, ALTURA = 2, RAIO = 0.13, REPOUSO = 0.02, INICIO = -0.55, FIM = 2.9; // REPOUSO: abaixo disso (m/s) a bola para
export const tempoDeZeno = (h, e) => Math.sqrt((2 * h) / G) * (1 + (2 * e) / (1 - e));

/** Avança h segundos resolvendo o instante exato de cada batida. Devolve quantas houve. */
export function avancar(b, e, h) {
  let batidas = 0;
  while (h > 0 && !b.parada) {
    const chao = (b.v + Math.sqrt(b.v * b.v + 2 * G * b.z)) / G;
    if (chao > h) { b.z += b.v * h - (G * h * h) / 2; b.v -= G * h; return batidas; }
    h -= chao; b.z = 0; b.v = -e * (b.v - G * chao); batidas++;
    if (b.v < REPOUSO) Object.assign(b, { v: 0, parada: true });
  }
  return batidas;
}

export default function (p) {
  const { COR } = p;
  const chao = p.caixote(5, 1, 0.04, COR.chao); chao.position.set(0.7, 0, -0.02);
  p.linha([[INICIO, 0, 0], [INICIO, 0, 2.3]], COR.apagado, 1.5); p.linha([[INICIO, 0, 0.005], [FIM, 0, 0.005]], COR.apagado, 1.5);
  p.rotulo('altura', [INICIO, 0, 2.42]); p.rotulo('tempo', [FIM - 0.05, 0, -0.16]);
  const bolas = [COR.turquesa, COR.laranja].map((cor, i) => ({ malha: p.bola(RAIO, cor), curva: p.linha([], cor, i ? 2 : 3), x: -1.35 + 0.4 * i }));
  const marca = p.linha([], COR.claro, 2, { tracejada: true }), nome = p.rotulo('', [0, 0, 0]);
  const e = p.faixa('Restituição e', { min: 0.4, max: 0.85, passo: 0.01, valor: 0.72, aoMudar: () => p.recomecar() });
  const acima = p.faixa('Laranja mais alta', { min: 0, max: 20, passo: 1, valor: 10, unidade: 'cm', aoMudar: () => p.recomecar() });
  const batidas = p.leitura('Batidas'), diferenca = p.leitura('Laranja − turquesa'), tempo = p.leitura('Tempo');
  let t, total, janela;

  p.inicio(() => {
    t = total = 0; const fim = tempoDeZeno(ALTURA, e.valor); janela = fim * 1.12;
    bolas.forEach((b, i) => Object.assign(b, { z: ALTURA + (i * acima.valor) / 100, v: 0, parada: false, pontos: [] }));
    const x = INICIO + ((FIM - INICIO) * fim) / janela; marca.pontos([[x, 0, 0], [x, 0, 1.5]]); nome.position.set(x, 0, 1.62); nome.texto(`fim em ${br(fim, 2)} s`);
  });
  p.fisica(0.005, (dobro) => {
    const h = dobro / 2;
    if (t >= janela) return;
    t += h; bolas.forEach((b, i) => { const n = avancar(b, e.valor, h); if (i === 0) total += n; b.pontos.push([INICIO + ((FIM - INICIO) * t) / janela, i ? 0.02 : 0, b.z]); });
  });
  p.quadro(() => {
    bolas.forEach((b) => { b.malha.position.set(b.x, 0, b.z + RAIO); if (t < janela) b.curva.pontos(b.pontos.filter((_, i) => i % 4 === 0)); });
    batidas(`${total}${bolas[0].parada ? ' (parou)' : ''}`); diferenca(`${br(100 * (bolas[1].z - bolas[0].z), 1)} cm`); tempo(`${br(t, 2)} s`);
  });
}
