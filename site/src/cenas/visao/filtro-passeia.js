import { br } from '../palco.js';

export const descricao = 'À esquerda, uma foto pequena de um copo ou de uma caixa. Uma janela de 3 por 3 passeia por ela, multiplica e soma. À direita, o resultado: turquesa onde a soma é positiva, laranja onde é negativa.';
export const dica = 'O filtro de borda vertical acende de um lado do objeto e fica negativo do outro. No meio liso, dá zero. Abaixe a luz: o desenho continua igual, só que mais fraco.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0.05], proporcao: 2.1 };

const N = 14, M = N - 2, C = 0.17;
export const FILTROS = {
  'borda vertical': [-1, 0, 1, -1, 0, 1, -1, 0, 1], 'borda horizontal': [-1, -1, -1, 0, 0, 0, 1, 1, 1],
  borrão: Array(9).fill(1 / 9), 'ponto isolado': [-1, -1, -1, -1, 8, -1, -1, -1, -1],
};
const dentro = (d) => Math.min(1, Math.max(0, 0.5 - d));
const FOTOS = {
  caixa: (x, y) => 0.2 + 0.6 * dentro(Math.max(Math.abs(x) - 4, Math.abs(y) - 3)),
  copo: (x, y) => { const r = Math.hypot(x, y), a = 0.2 + 0.6 * dentro(r - 5); return a + dentro(r - 2.7) * (0.28 - a); },
};
export function filtrar(foto, filtro) {
  return Array.from({ length: M * M }, (_, k) => { const i = Math.floor(k / M), j = k % M; return filtro.reduce((t, w, q) => t + w * foto[(i + Math.floor(q / 3)) * N + j + (q % 3)], 0); });
}

export default function (p) {
  const { COR, THREE } = p, Me = new THREE.Matrix4(), c = new THREE.Color(), zero = new THREE.Color(0x1b2a31), mais = new THREE.Color(COR.turquesa), menos = new THREE.Color(COR.laranja);
  const grade = (n, x0) => {
    const m = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(C * 0.94, 0.01, C * 0.94), new THREE.MeshBasicMaterial(), n * n)); m.frustumCulled = false;
    m.lugar = (i, j) => [x0 + (j - (n - 1) / 2) * C, 0, ((n - 1) / 2 - i) * C];
    for (let k = 0; k < n * n; k++) m.setMatrixAt(k, Me.makeTranslation(...m.lugar(Math.floor(k / n), k % n)));
    m.pintar = (fn) => { for (let k = 0; k < n * n; k++) { fn(k, c); m.setColorAt(k, c); } m.instanceColor.needsUpdate = true; }; return m;
  };
  const antes = grade(N, -1.75), depois = grade(M, 1.75), janela = p.linha([], COR.amarelo, 4), casa = p.linha([], COR.amarelo, 4);
  p.rotulo('foto', [-1.75, 0, 1.36]); p.rotulo('resultado', [1.75, 0, 1.36]); p.rotulo('filtro', [0, 0, 0.62], COR.amarelo);
  const numeros = Array.from({ length: 9 }, (_, q) => p.rotulo('', [((q % 3) - 1) * 0.3, 0, (1 - Math.floor(q / 3)) * 0.28], COR.claro));
  const quadrado = ([x, , z], l) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => [x + a * l, -0.1, z + b * l]);

  const nomes = Object.keys(FILTROS); let qual = 0, forma = 'caixa', foto, feito, k = 0, resto = 0;
  const luz = p.faixa('Luz', { min: 0.2, max: 1, passo: 0.05, valor: 1, aoMudar: refazer });
  const troca = p.botao(`Filtro: ${nomes[0]}`, () => { qual = (qual + 1) % nomes.length; troca.textContent = `Filtro: ${nomes[qual]}`; p.recomecar(); }, { destaque: true });
  const objeto = p.botao('Trocar por um copo', () => { forma = forma === 'caixa' ? 'copo' : 'caixa'; objeto.textContent = forma === 'caixa' ? 'Trocar por um copo' : 'Trocar por uma caixa'; p.recomecar(); });
  const ls = p.leitura('Soma nesta casa'), lm = p.leitura('Maior soma da foto');

  function refazer() {
    const filtro = FILTROS[nomes[qual]];
    foto = Array.from({ length: N * N }, (_, q) => luz.valor * FOTOS[forma]((q % N) - 6.5, Math.floor(q / N) - 6.5)); feito = filtrar(foto, filtro);
    numeros.forEach((r, q) => r.texto(nomes[qual] === 'borrão' ? '1/9' : br(filtro[q], 0)));
    antes.pintar((q, cor) => cor.setScalar(foto[q]).convertSRGBToLinear()); lm(br(Math.max(...feito), 2)); mostrar();
  }
  function mostrar() {
    const escala = nomes[qual] === 'borrão' ? 0.8 : 1.8, i = Math.floor(k / M), j = k % M;
    depois.pintar((q, cor) => { const v = q <= k ? feito[q] / escala : 0; cor.lerpColors(zero, v < 0 ? menos : mais, Math.min(1, Math.abs(v))); });
    janela.pontos(quadrado(antes.lugar(i + 1, j + 1), C * 1.5)); casa.pontos(quadrado(depois.lugar(i, j), C / 2)); ls(br(feito[k], 2));
  }
  p.inicio(() => { k = resto = 0; refazer(); });
  p.quadro((_, dt) => { resto += dt * 24; const n = Math.floor(resto); if (n > 0 && k < M * M - 1) { k = Math.min(M * M - 1, k + n); mostrar(); } resto -= n; });
}
