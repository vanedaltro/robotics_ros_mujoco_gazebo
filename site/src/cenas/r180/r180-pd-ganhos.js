import { br } from '../palco.js';
import { R180, GANHOS } from './modelo.js';
import { carregarR180 } from './cad.js';
import { acompanhar, posar } from './_camera.js';
import { grafico } from '../estimacao/_comum.js';

export const descricao = 'O R180 segurado só pelo PD de pitch. O leitor muda os dois ganhos e o atraso, e um gráfico mostra a inclinação dos últimos 3 segundos.';
export const dica = 'Tente: Kp abaixo de 0,034 (a gravidade ganha), Kd zero (vira pêndulo) e atraso de 12 ms (balança sem parar). Em pé, repare que ele vai embora.';
export const opcoes = { camera: [0.2, -0.46, 0.18], alvo: [0.05, 0, 0.088] };

const JANELA = 3; // s mostrados no gráfico

export default async function (p) {
  const { COR } = p;
  const cad = await carregarR180(p), seguir = acompanhar(p, { rapidez: 25 }); // sem malha de velocidade ele dispara
  // Só o PD: sem malha de velocidade, com o filtro de 10 ms no giroscópio usado no capítulo.
  const modelo = new R180({ filtro: true });
  Object.assign(modelo.controle, { Kv: 0, Ki: 0 });

  const quadro = p.adicionar(new p.THREE.Group()), antes = p.cena.children.length;
  const ponto = grafico(p, { origem: [0.09, 0.05, 0.05], largura: 0.15, altura: 0.09, t: [-JANELA, 0], v: [-10, 10], marcas: [-10, 0, 10], unidade: '°', titulo: 'inclinação φ' });
  const curva = p.linha([], COR.turquesa, 3);
  quadro.add(...p.cena.children.slice(antes)); // o gráfico anda junto com o robô

  const Kp = p.faixa('Kp', { min: 0, max: 0.3, passo: 0.001, valor: 0.161, unidade: 'N·m/rad' });
  const Kd = p.faixa('Kd', { min: 0, max: 0.012, passo: 0.0001, valor: 0.006, unidade: 'N·m·s/rad' });
  const atraso = p.faixa('Atraso', { min: 0, max: 20, passo: 1, valor: 0, unidade: 'ms' });
  p.botao('Soltar a +3° de novo', () => p.recomecar(), { destaque: true });
  p.botao('Empurrar', () => modelo.empurrar(0.03, 0.12));
  const estado = p.leitura('Situação'), eixo = p.leitura('O eixo andou');

  let historia;
  p.inicio(() => { modelo.zerar(3); historia = []; seguir.voltar(); quadro.position.x = 0; });
  p.fisica(0.001, () => {
    // Com os valores do capítulo na faixa, usa os ganhos sem arredondar.
    modelo.controle.Kp = Kp.valor === 0.161 ? GANHOS.Kp : Kp.valor;
    modelo.controle.Kd = Kd.valor === 0.006 ? GANHOS.Kd : Kd.valor;
    modelo.atraso = atraso.valor;
    modelo.passo();
    if (modelo.k % 12 === 0 && !modelo.caido) { historia.push((modelo.phi * 180) / Math.PI); if (historia.length > (JANELA * 1000) / 12) historia.shift(); }
  });
  p.quadro((_, dt) => {
    posar(cad, modelo); seguir(modelo.x, dt);
    quadro.position.x = modelo.x;
    const n = historia.length;
    curva.pontos(historia.map((v, i) => ponto((-(n - 1 - i) * 12) / 1000, v)));
    const balanco = Math.max(...historia.slice(-80).map(Math.abs));
    estado(modelo.caido ? 'caiu' : balanco > 0.5 && modelo.k > 250 ? `inclinado até ${br(balanco, 1)}°` : 'em pé');
    eixo(`${br(modelo.x * 100, 1)} cm`);
  });
}
