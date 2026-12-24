import { br } from '../palco.js';
import { grafico } from './_comum.js';
import { pintura } from '../matematica/_comum.js';

export const descricao = 'Dois robôs iguais batem na parede em câmera lenta. O de cima tem para-choque de metal e para em 10 milissegundos; o de baixo tem espuma e demora o que o leitor escolher. As duas áreas do gráfico de força são iguais.';
export const dica = 'Estique a batida: a área laranja fica do mesmo tamanho, só que baixa e comprida. O impulso não se negocia; a força, sim. Quem paga é o tanto que a espuma amassa.';
export const opcoes = { plano: true, altura: 6, alvo: [0, 0, 0] };

const M = 2, METAL = 10, ESC = 5, PAREDE = -0.6, LENTO = 0.03, ANTES = 0.06; // kg, ms, unidades por metro, ritmo, s

export default function (p) {
  const { COR } = p;
  const parede = p.caixote(0.2, 0.4, 4.2, COR.apagado); parede.position.set(PAREDE + 0.1, 0, 0.2);
  const robo = (z, cor, nome) => {
    p.linha([[-4.5, 0, z - 0.52], [PAREDE, 0, z - 0.52]], COR.risco, 2); p.rotulo(nome, [-3.4, 0, z + 0.75], cor);
    const c = p.caixote(1.3, 0.3, 0.6, COR.claro), rodas = [-0.4, 0.4].map((x) => { const r = p.roda(0.17, 0.32, COR.apagado); r.position.set(x, -0.05, -0.34); return r; }), choque = p.caixote(1, 0.28, 0.42, cor);
    c.add(...rodas); return { c, choque, z };
  };
  const duro = robo(1.25, COR.turquesa, 'metal: 10 ms'), mole = robo(-0.95, COR.laranja, 'espuma');
  let area, contorno;
  const g = grafico(p, { canto: [0.5, 0, -2], largura: 4, altura: 4, xs: [0, 220], ys: [0, 1.1], nomes: ['', 'força'] });
  for (const t of [50, 100, 200]) p.rotulo(t === 200 ? '200 ms' : String(t), [g(t, 0)[0], 0, -2.25]);
  area = [pintura(p, COR.turquesa, { opacidade: 0.6 }), pintura(p, COR.laranja, { opacidade: 0.6 })]; contorno = [p.linha([], COR.turquesa, 2.5), p.linha([], COR.laranja, 2.5)];
  const nomes = [p.rotulo('', [0, 0, 0], COR.turquesa), p.rotulo('', [0, 0, 0], COR.laranja)];

  let t;
  const zerar = () => { t = -ANTES; };
  const dura = p.faixa('Duração da batida com espuma', { min: 10, max: 200, passo: 10, valor: 100, unidade: 'ms', aoMudar: zerar }), vel = p.faixa('Velocidade', { min: 0.5, max: 2, passo: 0.1, valor: 1, unidade: 'm/s', aoMudar: zerar });
  p.botao('Bater de novo', zerar, { destaque: true });
  const lerF = p.leitura('Força: metal e espuma'), lerI = p.leitura('Impulso nos dois'), lerD = p.leitura('A espuma amassa');
  p.inicio(zerar);
  p.quadro((_, dt) => {
    t = Math.min(0.215, t + dt * LENTO);
    const v = vel.valor, topo = (M * v) / (METAL / 1000);
    [[duro, METAL], [mole, dura.valor]].forEach(([q, ms], i) => {
      const T = ms / 1000, F = (M * v) / T, amassa = (v * T) / 2, u = Math.min(Math.max(t, 0), T);
      // Força constante: a velocidade cai em linha reta e o robô anda vT/2 enquanto para.
      const andou = t < 0 ? v * t : v * u - (v * u * u) / (2 * T), folga = amassa + 0.012, tam = (folga - Math.max(0, andou)) * ESC;
      const bico = PAREDE - folga * ESC + andou * ESC; q.c.position.set(bico - 0.65, 0, q.z); q.choque.scale.x = Math.max(0.02, tam); q.choque.position.set(bico + tam / 2, 0, q.z);
      const h = F / topo, fim = g(u * 1000, 0)[0], x0 = g(0, 0)[0], z0 = g(0, 0)[2], z1 = g(0, h)[2];
      area[i].mostrar(u ? [[x0, z0, z1], [fim, z0, z1]] : []);
      contorno[i].pontos([[x0, -0.1, z0], [x0, -0.1, z1], [g(ms, 0)[0], -0.1, z1], [g(ms, 0)[0], -0.1, z0]]);
      nomes[i].texto(`${br(F, 0)} N`); nomes[i].position.set(i ? Math.max(x0 + 1, (x0 + g(ms, 0)[0]) / 2) : x0 + 0.65, 0, z1 + (i ? 0.2 : -0.15));
    });
    nomes[1].visible = dura.valor > 20;
    lerF(`${br(topo, 0)} e ${br((M * v) / (dura.valor / 1000), 0)} N`); lerI(`${br(M * v, 1)} N·s`); lerD(`${br((v * dura.valor) / 2, 0)} mm`);
  });
}
