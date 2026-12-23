import { br } from '../palco.js';

export const descricao = 'Duas curvas em sino sobre a mesma reta: o que o robô achava e o que o sensor diz. Uma terceira curva, mais alta e estreita, mostra a mistura das duas.';
export const dica = 'Arraste a variância do sensor: a curva turquesa corre para o lado de quem tem mais certeza e é sempre a mais estreita das três.';
export const opcoes = { plano: true, altura: 4.9, alvo: [0.6, 0, 1.75] };
export const estatica = true;

export function fundir(m, P, z, R) {
  const K = P / (P + R);
  return { K, media: m + K * (z - m), P: (1 - K) * P };
}
const ESCALA = 1.7; // só para o desenho: metros de tela por unidade de densidade
const sino = (x, media, P) => (ESCALA * Math.exp(-((x - media) ** 2) / (2 * P))) / Math.sqrt(2 * Math.PI * P);

export default function (p) {
  const { COR, THREE } = p;
  p.linha([[-3.4, 0, 0], [4.6, 0, 0]], COR.apagado, 1.5);
  for (let x = -3; x <= 4; x++) { p.linha([[x, 0, 0], [x, 0, -0.07]], COR.apagado, 1.5); p.rotulo(`${br(x, 0)} m`, [x, 0, -0.27], COR.apagado); }
  const curva = (cor, largura, y) => ({ linha: p.linha([], cor, largura), pe: p.linha([], cor, 1.5, { tracejada: true }), nome: p.rotulo('', [0, 0, 0], cor), y });
  const antes = curva(COR.claro, 2.5, 0), sensor = curva(COR.laranja, 2.5, -1), depois = curva(COR.turquesa, 5, -2);
  // Miolo da mistura, preenchido.
  const N = 120, miolo = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(1, 1, N, 1), new THREE.MeshBasicMaterial({ color: COR.turquesa, transparent: true, opacity: 0.2, side: THREE.DoubleSide })));
  miolo.frustumCulled = false;

  const z = p.faixa('Leitura do sensor', { min: -2, max: 3, passo: 0.1, valor: 1, unidade: 'm', aoMudar: atualizar });
  const P = p.faixa('Variância do robô (P)', { min: 0.1, max: 2, passo: 0.05, valor: 1, unidade: 'm²', aoMudar: atualizar });
  const R = p.faixa('Variância do sensor (R)', { min: 0.1, max: 2, passo: 0.05, valor: 0.25, unidade: 'm²', aoMudar: atualizar });
  const ganho = p.leitura('Ganho K'), media = p.leitura('Posição final'), variancia = p.leitura('Variância final');

  function desenhar(c, centro, var_, texto, lado) {
    const pontos = Array.from({ length: 161 }, (_, i) => -3.4 + i * 0.05).map((x) => [x, c.y, sino(x, centro, var_)]);
    c.linha.pontos(pontos);
    c.pe.pontos([[centro, c.y, 0], [centro, c.y, sino(centro, centro, var_)]]);
    c.nome.texto(texto);
    c.nome.center.set(lado, 0.5);
    // O nome fica na encosta, do lado de fora, para não cair em cima da outra curva.
    const x = Math.max(-1.8, Math.min(3, centro + (0.5 - lado) * 2 * 1.2 * Math.sqrt(var_))); // cabe também no celular
    c.nome.position.set(x, c.y, sino(x, centro, var_) + 0.12);
  }
  function atualizar() {
    const f = fundir(0, P.valor, z.valor, R.valor), lado = z.valor >= 0 ? 1 : 0;
    desenhar(antes, 0, P.valor, 'o robô achava', lado);
    desenhar(sensor, z.valor, R.valor, 'sensor', 1 - lado);
    desenhar(depois, f.media, f.P, '', 0.5);
    depois.nome.texto('juntando os dois');
    depois.nome.position.set(f.media, -2, sino(f.media, f.media, f.P) + 0.22);
    const pos = miolo.geometry.attributes.position, d = 4 * Math.sqrt(f.P);
    for (let i = 0; i <= N; i++) {
      const x = f.media - d + (2 * d * i) / N;
      pos.setXYZ(i, x, -0.5, sino(x, f.media, f.P)); pos.setXYZ(i + N + 1, x, -0.5, 0);
    }
    pos.needsUpdate = true;
    ganho(br(f.K, 2)); media(`${br(f.media, 2)} m`); variancia(`${br(f.P, 3)} m²`);
    p.desenhar();
  }
  atualizar();
}
