import { br } from '../palco.js';

export const descricao = 'Um quarto de círculo de raio 1 com um ângulo que encolhe. A altura do seno, o arco e a altura da tangente ficam quase do mesmo tamanho.';
export const dica = 'Turquesa é o seno, branco é o arco (o próprio ângulo) e laranja é a tangente. Diminua o ângulo: os três se igualam e a razão, presa entre o cosseno e 1, vai para 1.';
export const opcoes = { plano: true, altura: 2.1, alvo: [0.75, 0, 0.72] };
export const estatica = true;

export default function (p) {
  const { COR, THREE } = p;
  const arco = (de, ate) => Array.from({ length: 49 }, (_, i) => { const a = de + ((ate - de) * i) / 48; return [Math.cos(a), 0, Math.sin(a)]; });
  p.linha([[-0.3, 0, 0], [1.7, 0, 0]], COR.apagado, 1.5);
  p.linha([[0, 0, -0.15], [0, 0, 1.6]], COR.apagado, 1.5);
  p.linha(arco(0, Math.PI / 2), COR.risco, 2);
  p.rotulo('1', [1, 0, -0.1]);

  // Um triângulo para cada região; a fatia fica por baixo como leque de 48 triângulos.
  const regiao = (cor, y, n) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * n), 3));
    const m = p.adicionar(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })));
    m.frustumCulled = false; m.position.y = y;
    m.pontos = (bordas) => { bordas.slice(1).forEach((b, i) => g.attributes.position.array.set([0, 0, 0, ...bordas[i], ...b], 9 * i)); g.attributes.position.needsUpdate = true; };
    return m;
  };
  const grande = regiao(COR.laranja, 0.3, 1), fatia = regiao(COR.claro, 0.2, 48), pequeno = regiao(COR.turquesa, 0.1, 1);
  const raio = p.linha([], COR.apagado, 2), curva = p.linha([], COR.claro, 5), seno = p.linha([], COR.turquesa, 5), tangente = p.linha([], COR.laranja, 5);
  const nomeSeno = p.rotulo('sen θ', [0, 0, 0], COR.turquesa), nomeTangente = p.rotulo('tg θ', [0, 0, 0], COR.laranja), nomeAngulo = p.rotulo('θ', [0, 0, 0]);

  const angulo = p.faixa('Ângulo θ', { min: 0.05, max: 0.95, passo: 0.01, valor: 0.9, unidade: 'rad', aoMudar: atualizar });
  const menor = p.leitura('cos θ'), razao = p.leitura('sen θ / θ'), maior = p.leitura('Teto');

  function atualizar() {
    const a = angulo.valor, c = Math.cos(a), s = Math.sin(a), t = Math.tan(a), borda = arco(0, a);
    grande.pontos([[1, 0, 0], [1, 0, t]]); fatia.pontos(borda); pequeno.pontos([[1, 0, 0], [c, 0, s]]);
    raio.pontos([[0, 0, 0], [1, 0, t]]); curva.pontos(borda);
    seno.pontos([[c, 0, 0], [c, 0, s]]); tangente.pontos([[1, 0, 0], [1, 0, t]]);
    nomeSeno.position.set(c - 0.17, 0, s * 0.4); nomeTangente.position.set(1.15, 0, t * 0.6);
    nomeAngulo.position.set(0.32 * Math.cos(a / 2), 0, 0.32 * Math.sin(a / 2));
    // Em ângulo pequeno os nomes cairiam uns sobre os outros.
    nomeSeno.visible = nomeAngulo.visible = a > 0.3;
    menor(br(c, 4)); razao(br(s / a, 4)); maior('1');
    p.desenhar();
  }
  atualizar();
}
