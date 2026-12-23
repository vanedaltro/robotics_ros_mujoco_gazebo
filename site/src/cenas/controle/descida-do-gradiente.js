import { br } from '../palco.js';

export const descricao = 'Uma bolinha desce um vale estreito dando passos contra o gradiente. Com passo grande demais ela sobe a parede e sai do vale.';
export const dica = 'O limite é 0,25: abaixo dele o zigue-zague morre, acima ele cresce. Newton conhece a curvatura e chega em um passo.';
export const opcoes = { proporcao: 1.5, camera: [4.3, -2.4, 3.6], alvo: [0, 0, 0.3] };

const INICIO = [1.5, 1.2], PASSOS = 22, ALTO = 0.1, BORDA = [2, 1.7]; // altura do desenho: 0,1 por unidade de f
export const f = ([x, y]) => x * x + 4 * y * y;
export const descer = ([x, y], eta) => [x - eta * 2 * x, y - eta * 8 * y];

export default function (p) {
  const { COR, THREE } = p;
  const geo = new THREE.PlaneGeometry(2 * BORDA[0], 2 * BORDA[1], 80, 68), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, ALTO * f([pos.getX(i), pos.getY(i)]));
  geo.computeVertexNormals();
  p.adicionar(new THREE.Mesh(geo, p.material(0x2a5560, { side: THREE.DoubleSide, roughness: 0.8 })));
  const sobre = ([x, y], folga = 0.02) => [x, y, ALTO * f([x, y]) + folga];
  // Curvas de nível: elipses de semieixos √c e √c/2.
  for (const c of [0.25, 1, 2.25, 4]) p.linha(Array.from({ length: 73 }, (_, i) => { const a = (i * Math.PI) / 36; return sobre([Math.sqrt(c) * Math.cos(a), (Math.sqrt(c) / 2) * Math.sin(a)], 0.008); }), COR.risco, 1.5);
  const bola = p.bola(0.08, COR.laranja), trilha = p.linha([], COR.laranja, 3.5), largada = p.bola(0.05, COR.claro);
  largada.position.set(...sobre(INICIO, 0.04)); p.rotulo('largada', [INICIO[0], INICIO[1], ALTO * f(INICIO) + 0.25]);
  p.bola(0.045, COR.turquesa); p.rotulo('fundo', [0, -0.25, 0.02], COR.turquesa);

  let caminho, newton = false, andado;
  const eta = p.faixa('Tamanho do passo η', { min: 0.01, max: 0.3, passo: 0.01, valor: 0.19, aoMudar: () => { newton = false; p.recomecar(); } });
  p.botao('Descer com Newton', () => { newton = true; p.recomecar(); }, { destaque: true });
  p.botao('Descer com o gradiente', () => { newton = false; p.recomecar(); });
  const passo = p.leitura('Passo'), lugar = p.leitura('Ponto (x; y)'), altura = p.leitura('Altura f');
  p.inicio(() => {
    andado = 0;
    caminho = [INICIO];
    if (newton) caminho.push([0, 0]);
    else for (let i = 0; i < PASSOS; i++) caminho.push(descer(caminho[i], eta.valor));
  });
  const dentro = ([x, y]) => Math.abs(x) <= BORDA[0] && Math.abs(y) <= BORDA[1];
  // O passo é um salto: o ponto do meio fica sobre a superfície só para o olho acompanhar.
  const meio = (a, b, u) => [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])];

  p.quadro((_, dt) => {
    andado = Math.max(0, andado + 2 * dt);
    if (andado > caminho.length + 3) andado = 0;
    const n = Math.min(Math.floor(andado), caminho.length - 1), atual = caminho[n], pontos = [sobre(INICIO)];
    // Trilha em pedacinhos, colada na superfície, até o passo atual ou até a borda do vale.
    let fim = INICIO;
    fora: for (let i = 1; i <= n; i++) for (let u = 0.05; u < 1.01; u += 0.05) {
      const q = meio(caminho[i - 1], caminho[i], u);
      if (!dentro(q)) break fora;
      pontos.push(sobre(q)); fim = q;
    }
    trilha.pontos(pontos);
    bola.position.set(...sobre(dentro(atual) ? atual : fim, 0.08));
    bola.material.color.set(dentro(atual) ? COR.laranja : COR.vermelho);
    passo(`${n} de ${caminho.length - 1}`); lugar(`(${br(atual[0], 3)}; ${br(atual[1], 3)})`);
    altura(dentro(atual) ? br(f(atual), 3) : `${br(f(atual), 1)}: saiu do vale`);
  });
}
