import { br } from '../palco.js';
import { amostrar, vidro } from './_comum.js';

export const descricao = 'Uma colina mostra a densidade gaussiana em duas dimensões. No chão ficam 500 erros sorteados e a elipse que deve conter 95% deles.';
export const dica = 'Leve a correlação a zero e a elipse se alinha aos eixos. Perto de ±0,9 os dois erros viram quase um só.';
export const opcoes = { camera: [1.2, -2.5, 1.7], alvo: [0, 0, 0.36] };
export const estatica = true;

const N = 500, NO_AR = 0.4, ESCALA = 0.07; // altura de desenho por unidade de densidade (1/m²)
const CHI2 = 5.991; // 95% de uma gaussiana 2D ficam a menos de √5,991 desvios do centro

export default function (p) {
  const { THREE, COR } = p;
  p.piso(3.2, 32);
  p.linha([[-1, 0, 0], [1, 0, 0]], COR.apagado, 1.3); p.linha([[0, -1, 0], [0, 1, 0]], COR.apagado, 1.3);
  p.rotulo('erro em x', [1.1, 0, 0]); p.rotulo('erro em y', [0, -1.08, 0]);

  const colina = p.malha(new THREE.RingGeometry(0.001, 3, 64, 24), COR.turquesa, vidro(0.5)); // até 3 desvios
  colina.position.z = NO_AR;
  const padrao = colina.geometry.attributes.position.clone();
  const alturas = colina.geometry.attributes.position;
  const nuvem = p.adicionar(new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: COR.claro, size: 0.022 })));
  const pontos = new THREE.BufferAttribute(new Float32Array(3 * N), 3); nuvem.geometry.setAttribute('position', pontos); nuvem.frustumCulled = false;
  const elipse = p.linha([], COR.laranja, 3.5), eixos = [p.linha([], COR.laranja, 1.8), p.linha([], COR.laranja, 1.8)];

  const sx = p.faixa('Desvio em x', { min: 0.18, max: 0.3, passo: 0.01, valor: 0.2, unidade: 'm', aoMudar: atualizar });
  const sy = p.faixa('Desvio em y', { min: 0.18, max: 0.3, passo: 0.01, valor: 0.25, unidade: 'm', aoMudar: atualizar });
  const rho = p.faixa('Correlação', { min: -0.9, max: 0.9, passo: 0.05, valor: 0.6, aoMudar: atualizar });
  p.botao('Sortear outros 500', () => { sortear(); atualizar(); }, { destaque: true });
  const cov = p.leitura('Covariância'), desvios = p.leitura('Desvios nos eixos da elipse'), dentro = p.leitura('Dentro da elipse de 95%');

  // Sorteio padrão (média 0, desvio 1): a matriz deforma sempre a mesma nuvem.
  let z;
  const sortear = () => { z = Array.from({ length: N }, () => { const r = Math.sqrt(-2 * Math.log(1 - Math.random())), a = 2 * Math.PI * Math.random(); return [r * Math.cos(a), r * Math.sin(a)]; }); };

  function atualizar() {
    const X = sx.valor, Y = sy.valor, R = rho.valor, c = R * X * Y, resto = Math.sqrt(1 - R * R);
    z.forEach(([a, b], i) => pontos.setXYZ(i, X * a, Y * (R * a + resto * b), 0.01)); pontos.needsUpdate = true;
    for (let i = 0; i < alturas.count; i++) {
      const a = padrao.getX(i), b = padrao.getY(i);
      alturas.setXYZ(i, X * a, Y * (R * a + resto * b), (ESCALA * Math.exp(-(a * a + b * b) / 2)) / (2 * Math.PI * X * Y * resto));
    }
    alturas.needsUpdate = true; colina.geometry.computeVertexNormals();

    // Autovalores e direção principal da matriz simétrica 2×2.
    const meio = (X * X + Y * Y) / 2, raio = Math.hypot((X * X - Y * Y) / 2, c), giro = Math.atan2(2 * c, X * X - Y * Y) / 2;
    const s = [Math.sqrt(meio + raio), Math.sqrt(meio - raio)], k = Math.sqrt(CHI2);
    const ponto = (a, b) => [a * Math.cos(giro) - b * Math.sin(giro), a * Math.sin(giro) + b * Math.cos(giro), 0.015];
    elipse.pontos(amostrar(0, 2 * Math.PI, 80, (a) => ponto(k * s[0] * Math.cos(a), k * s[1] * Math.sin(a))));
    eixos[0].pontos([ponto(-k * s[0], 0), ponto(k * s[0], 0)]); eixos[1].pontos([ponto(0, -k * s[1]), ponto(0, k * s[1])]);

    cov(`${br(c, 4)} m²`); desvios(`${br(s[0], 3)} e ${br(s[1], 3)} m`);
    dentro(`${br((100 * z.filter(([a, b]) => a * a + b * b < CHI2).length) / N, 1)}%`);
    p.desenhar();
  }
  sortear(); atualizar();
}
