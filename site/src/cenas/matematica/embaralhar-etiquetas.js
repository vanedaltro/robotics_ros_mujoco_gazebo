import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { barras } from './_comum.js';

export const descricao = 'Duas caixas, A e B, guardam os empurrões de cada robô: vermelho caiu, turquesa ficou em pé. As bolinhas são embaralhadas entre as caixas, e um histograma embaixo conta as diferenças que a sorte produz sozinha.';
export const dica = 'Laranja: embaralhadas com diferença igual ou maior que a do experimento. Muita laranja quer dizer que a sorte explica. Aperte "100 empurrões cada": a mesma taxa de quedas passa a convencer.';
export const opcoes = { camera: [0, -6.3, 2.5], alvo: [0, 0, 1.15] };

const VOLTAS = 20000;
/** Diferença de quedas (A − B) depois de dar as etiquetas ao acaso. */
export function embaralhar(total, n, s) {
  let restam = total, a = 0;
  for (let i = 0; i < n; i++) if (s.uniforme() * (2 * n - i) < restam) { restam--; a++; }
  return 2 * a - total;
}

export default function (p) {
  const { COR, THREE } = p, blocos = barras(p, 201), M = new THREE.Matrix4(), c = new THREE.Color();
  const bolas = p.adicionar(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.5 }), 200)); bolas.frustumCulled = false;
  const caixa = (x) => p.linha([[x - 0.75, 0, 1.45], [x + 0.75, 0, 1.45], [x + 0.75, 0, 2.75], [x - 0.75, 0, 2.75], [x - 0.75, 0, 1.45]], COR.apagado, 2);
  caixa(-1.2); caixa(1.2); const placas = [p.rotulo('', [-1.2, 0, 2.95], COR.claro), p.rotulo('', [1.2, 0, 2.95], COR.claro)];
  p.linha([[-2.5, -0.2, 0], [2.5, -0.2, 0]], COR.apagado, 1.5); p.rotulo('quedas de A menos quedas de B', [0, -0.2, -0.55], COR.apagado);
  p.rotulo('0', [0, -0.2, -0.17], COR.apagado); const marcas = [p.rotulo('', [0, 0, 0], COR.laranja), p.rotulo('', [0, 0, 0], COR.laranja)];

  let s, n = 20, contas, feitas, extremas, lugares, espera, sorteio;
  const refazer = { aoMudar: () => p.recomecar() };
  const A = p.faixa('Quedas de A em 20', { min: 0, max: 20, passo: 1, valor: 8, ...refazer }), B = p.faixa('Quedas de B em 20', { min: 0, max: 20, passo: 1, valor: 4, ...refazer });
  const troca = p.botao('100 empurrões cada', () => { n = n === 20 ? 100 : 20; troca.textContent = n === 20 ? '100 empurrões cada' : '20 empurrões cada'; p.recomecar(); }, { destaque: true });
  const lv = p.leitura('Diferença vista'), le = p.leitura('Embaralhadas'), lp = p.leitura('Valor-p');

  const quedas = () => [(A.valor * n) / 20, (B.valor * n) / 20], escala = () => (n === 20 ? 0.12 : 0.05), caiu = (i) => { const [a, b] = quedas(); return i < n ? i < a : i - n < b; };
  const vaga = (k) => { const lado = k < n ? -1.2 : 1.2, i = k % n, col = n === 20 ? 5 : 10, lin = n / col; return [lado - 0.62 + (1.24 * (i % col)) / (col - 1), 0, 2.62 - (1.04 * Math.floor(i / col)) / (lin - 1)]; };
  const placar = () => { const q = [0, 0]; lugares.forEach((k, i) => { if (caiu(i)) q[k < n ? 0 : 1]++; }); placas.forEach((r, i) => r.texto(`${'AB'[i]}: ${q[i]} quedas`)); };
  const histograma = (quantas) => {
    const [a, b] = quedas(), vista = Math.abs(a - b);
    for (let k = 0; k < quantas; k++) { const d = embaralhar(a + b, n, s); contas.set(d, (contas.get(d) ?? 0) + 1); extremas += Math.abs(d) >= vista; feitas++; }
    const alto = Math.max(...contas.values());
    blocos.mostrar([...contas].map(([d, q]) => [d * escala(), (1.1 * q) / alto, Math.abs(d) >= vista ? COR.laranja : COR.turquesa]), 2 * escala() * 0.85);
    lv(br(a - b, 0)); le(br(feitas, 0)); lp(br(extremas / feitas, 3));
  };
  p.inicio(() => {
    s = sorteador(6); sorteio = sorteador(7); contas = new Map(); feitas = extremas = 0; espera = 1.2; lugares = Array.from({ length: 2 * n }, (_, i) => i);
    const [a, b] = quedas(), vista = Math.abs(a - b);
    marcas.forEach((m, i) => { const d = i ? vista : -vista; m.visible = vista > 0; m.position.set(d * escala(), -0.2, -0.17); m.texto(br(d, 0)); });
    bolas.count = 2 * n; bolas.posicoes = lugares.map(vaga); bolas.posicoes.forEach((_, i) => bolas.setColorAt(i, c.setHex(caiu(i) ? COR.vermelho : COR.turquesa))); bolas.instanceColor.needsUpdate = true;
    placar(); histograma(100);
  });
  p.quadro((_, dt) => {
    if (dt > 0 && feitas < VOLTAS) histograma(60);
    if ((espera -= dt) < 0) { // embaralhada que aparece na tela
      espera = 1.6; for (let i = lugares.length - 1; i > 0; i--) { const j = sorteio.inteiro(i + 1); [lugares[i], lugares[j]] = [lugares[j], lugares[i]]; }
      placar();
    }
    const raio = n === 20 ? 0.085 : 0.045, puxa = 1 - Math.exp(-7 * dt);
    bolas.posicoes.forEach((q, i) => { const alvo = vaga(lugares[i]); for (const e of [0, 1, 2]) q[e] += puxa * (alvo[e] - q[e]); bolas.setMatrixAt(i, M.makeScale(raio, raio, raio).setPosition(...q)); });
    bolas.instanceMatrix.needsUpdate = true;
  });
}
