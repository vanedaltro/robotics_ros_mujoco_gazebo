import { br } from '../palco.js';
import { grafico } from './_comum.js';

export const descricao = 'Um ponteiro laranja mostra o ângulo pedido, que balança como um seno. O ponteiro turquesa, do motor, balança na mesma frequência, menor e atrasado.';
export const dica = 'Mesmo ritmo, dois estragos: a amplitude encolhe e a resposta atrasa. Em 2 rad/s dá para ler os 45° no gráfico, um oitavo de volta.';
export const opcoes = { plano: true, altura: 3.1, alvo: [1.5, 0, 0.2] };

const TAU = 0.5; // s
export const ganho = (w) => 1 / Math.hypot(1, w * TAU);
export const fase = (w) => -Math.atan(w * TAU);

export default function (p) {
  const { COR, THREE } = p;
  const disco = p.malha(new THREE.CylinderGeometry(1.0, 1.0, 0.08, 64), COR.chao);
  disco.position.y = 0.3; p.rotulo('motor', [0, 0, -0.35]);
  const ponteiros = [[COR.laranja, 1.0], [COR.turquesa, 0.86]].map(([cor, tamanho], i) => {
    const eixo = p.adicionar(new THREE.Group()), haste = p.caixote(0.07, 0.05, tamanho, cor);
    haste.position.set(0, -0.1 * i, tamanho / 2); eixo.add(haste);
    return eixo;
  });
  p.bola(0.09, COR.claro).position.y = -0.4;
  const g = grafico(p, { em: [1.35, 0, -0.8], largura: 2.5, altura: 2, t: [0, 2], v: [-1.1, 1.1] });
  g.nivel(0, COR.apagado);
  const curvas = [g.curva(COR.laranja, 3), g.curva(COR.turquesa, 3)], pontos = [g.marca(COR.laranja, 0.07), g.marca(COR.turquesa, 0.07)];
  p.rotulo('pedido: 1 rad', [1.95, 0, 1.4], COR.laranja); p.rotulo('motor', [3.0, 0, 1.4], COR.turquesa);
  const janela = p.rotulo('', [2.6, 0, -0.98]);

  const w = p.faixa('Frequência ω', { min: 0.2, max: 20, passo: 0.1, valor: 2, unidade: 'rad/s', aoMudar: tracar });
  const amplitude = p.leitura('Ganho'), atraso = p.leitura('Fase'), decibel = p.leitura('Em decibéis');
  // Em regime a resposta é outro seno: basta o ganho e a fase de G(jω) = 1/(1 + jωτ).
  const pedido = (a) => Math.sin(a), motor = (a) => ganho(w.valor) * Math.sin(a + fase(w.valor));
  let angulo = 0;

  function tracar() {
    curvas.forEach((c, i) => c.dados(Array.from({ length: 121 }, (_, j) => [j / 60, [pedido, motor][i]((j / 60) * 2 * Math.PI)])));
    janela.texto(`dois ciclos: ${br((4 * Math.PI) / w.valor, 2)} s`);
    amplitude(br(ganho(w.valor), 3)); atraso(`${br((fase(w.valor) * 180) / Math.PI, 1)}°`); decibel(`${br(20 * Math.log10(ganho(w.valor)), 1)} dB`);
  }
  p.inicio(() => { angulo = 0; tracar(); });
  p.quadro((_, dt) => {
    angulo = (angulo + w.valor * dt) % (4 * Math.PI);
    [pedido, motor].forEach((f, i) => { ponteiros[i].rotation.y = f(angulo); pontos[i].em(angulo / (2 * Math.PI), f(angulo)); });
  });
}
