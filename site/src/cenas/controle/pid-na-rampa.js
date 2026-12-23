import { br } from '../palco.js';
import { grafico, ralear, repetir } from './_comum.js';

export const descricao = 'Um carrinho tenta parar numa marca a 1 metro usando um PID. Um gráfico ao lado mostra a posição no tempo, no plano ou numa subida.';
export const dica = 'Ponha D até o vaivém sumir, ligue a rampa e veja o erro que sobra. Depois ponha I. Com Ki acima de Kp(2 + Kd)/8 a malha desanda. A animação roda em dobro.';
export const opcoes = { proporcao: 1.45, camera: [0.62, -3.5, 1.1], alvo: [0.62, 0, 0.62] };

const M = 8, B = 2, H = 0.01, T = 20, RAMPA = 2;

/** Mesmo laço do capítulo: devolve [x, u] a cada 10 ms. */
export function simular(Kp, Ki, Kd, rampa, duracao = T) {
  let x = 0, v = 0, soma = 0;
  const lista = [];
  for (let i = 0; i <= Math.round(duracao / H); i++) {
    const e = 1 - x, u = Kp * e + Ki * soma - Kd * v;
    soma += H * e; v += (H * (u - B * v - rampa)) / M; x += H * v;
    lista.push([x, u]);
  }
  return lista;
}

export default function (p) {
  const { COR, THREE } = p;
  // O chão inteiro inclina: 2 N em 8 kg é uma subida de 1,5°, desenhada na medida certa.
  const pista = p.adicionar(new THREE.Group()), carro = new THREE.Group();
  const trilho = p.caixote(3.2, 0.5, 0.04, COR.chao), marca = p.caixote(0.02, 0.5, 0.012, COR.amarelo);
  trilho.position.set(0.6, 0, -0.02); marca.position.set(1, 0, 0.004);
  const corpo = p.caixote(0.3, 0.24, 0.1, COR.turquesa); corpo.position.z = 0.12;
  const rodas = [[-0.1, -0.13], [0.1, -0.13], [-0.1, 0.13], [0.1, 0.13]].map(([x, y]) => { const r = p.roda(0.06, 0.03, COR.claro); r.position.set(x, y, 0.06); return r; });
  const risco = p.linha([[0, 0, 0.17], [0, 0, 0.3]], COR.turquesa, 3), forca = p.seta([0, 0, 0], [0, 0, 1], COR.laranja, 0.014);
  carro.add(corpo, ...rodas, risco, forca); pista.add(trilho, marca, carro);
  p.rotulo('alvo: 1 m', [1, -0.32, 0], COR.amarelo);

  const g = grafico(p, { em: [-0.5, 0.6, 0.5], largura: 2.3, altura: 0.85, t: [0, T], v: [0, 1.75] });
  g.nivel(1, COR.amarelo); const curva = g.curva(COR.turquesa, 3), ponto = g.marca(COR.claro, 0.025);
  p.rotulo('posição', [-0.28, 0.6, 1.42]); p.rotulo('20 s', [1.72, 0.6, 0.42]);

  const refazer = { aoMudar: () => p.recomecar() };
  const kp = p.faixa('Kp', { min: 0, max: 40, passo: 1, valor: 8, unidade: 'N/m', ...refazer });
  const kd = p.faixa('Kd', { min: 0, max: 40, passo: 1, valor: 0, unidade: 'N·s/m', ...refazer });
  const ki = p.faixa('Ki', { min: 0, max: 20, passo: 0.5, valor: 0, unidade: 'N/(m·s)', ...refazer });
  let rampa = 0, dados;
  p.botao('Inclinar a pista', (b) => { rampa = RAMPA - rampa; b.textContent = rampa ? 'Voltar ao plano' : 'Inclinar a pista'; p.recomecar(); }, { destaque: true });
  const posicao = p.leitura('Posição agora'), pico = p.leitura('Posição máxima'), fim = p.leitura('Depois de 20 s');

  p.inicio(() => {
    dados = simular(kp.valor, ki.valor, kd.valor, rampa);
    curva.dados(ralear(dados, 5).map(([x], i) => [i * 5 * H, x]));
    pista.rotation.y = -Math.asin(rampa / (M * 9.81));
    pico(`${br(Math.max(...dados.map(([x]) => x)), 2)} m`); fim(`${br(dados.at(-1)[0], 2)} m`);
  });
  repetir(p, T, (t) => {
    const [x, u] = dados[Math.round(t / H)], fora = x < -0.9 || x > 2.1;
    carro.position.x = Math.min(2.1, Math.max(-0.9, x));
    corpo.material.color.set(fora ? COR.vermelho : COR.turquesa);
    rodas.forEach((r) => { r.rotation.y = x / 0.06; });
    // 8 N de força dão 64 cm de seta.
    const tamanho = Math.max(-0.7, Math.min(0.7, u * 0.08));
    forca.mover([0, 0, 0.36], [tamanho, 0, 0.36]);
    ponto.em(t, x); posicao(`${br(x, 2)} m`);
  }, { ritmo: 2 });
}
