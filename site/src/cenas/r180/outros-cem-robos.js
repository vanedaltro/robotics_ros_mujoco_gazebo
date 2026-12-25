import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';

export const descricao = 'Dois controles fazem a prova com robôs sorteados, e cada quadrado vermelho é uma perda. Embaixo, o resultado de duas mil provas iguais a essa mostra o quanto o placar varia só por sorte.';
export const dica = 'Sorteie outra prova várias vezes com 25 robôs: a ordem troca sozinha. Com 400, os dois morros se separam e a sorte para de mandar.';
export const opcoes = { plano: true, altura: 3.55, alvo: [0, 0, 0.08], proporcao: 1.3 };

// Perdas fora da faixa medidas no capítulo, usadas aqui como a chance verdadeira de cada controle.
export const CHANCES = { PID: 0.48, 'MPC linear': 0.46, 'LQR + PPO': 0.38, 'MPC não linear': 0.29, 'rede única': 0.27, LQR: 0.21 };
const PROVAS = 2000, MAIOR = 400;
export function faixa95(quedas, n) {
  const z = 1.96, q = quedas / n, centro = (q + z * z / (2 * n)) / (1 + z * z / n), meia = (z * Math.sqrt((q * (1 - q)) / n + z * z / (4 * n * n))) / (1 + z * z / n);
  return [centro - meia, centro + meia];
}
const prova = (s, chance, n) => Array.from({ length: n }, () => s.uniforme() < chance);
const contar = (l) => l.reduce((a, b) => a + b, 0);
/** Repete a prova muitas vezes. Devolve as perdas de cada uma e a fração em que o LQR perde mais ou empata. */
export function repetirProva(chance, n, semente = 7) {
  const s = sorteador(semente), outro = [], lqr = []; let trocou = 0;
  for (let k = 0; k < PROVAS; k++) { outro.push(contar(prova(s, chance, n))); lqr.push(contar(prova(s, CHANCES.LQR, n))); if (lqr[k] >= outro[k]) trocou++; }
  return { outro, lqr, trocou: trocou / PROVAS };
}

export default function (p) {
  const { COR, THREE } = p, CORES = [COR.laranja, COR.turquesa], LADO = 1.05, mat = new THREE.Matrix4(), cor = new THREE.Color();
  const grade = (x) => {
    const o = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.02, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAIOR)); o.frustumCulled = false; o.setColorAt(0, cor);
    return { nome: p.rotulo('', [x, 0, 1.62]), placar: p.rotulo('', [x, 0, 0.3]), pintar(lista, viva) {
      const lado = Math.ceil(Math.sqrt(lista.length)), casa = LADO / lado; o.count = lista.length;
      lista.forEach((caiu, i) => { mat.makeScale(casa * 0.82, 1, casa * 0.82).setPosition(x + ((i % lado) - (lado - 1) / 2) * casa, 0, 0.98 + ((lado - 1) / 2 - Math.floor(i / lado)) * casa); o.setMatrixAt(i, mat); o.setColorAt(i, cor.setHex(caiu ? COR.vermelho : viva)); });
      o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true;
    } };
  };
  const grades = [grade(-0.85), grade(0.85)], X = (f) => -1.6 + 3.2 * (f / 0.8), CHAO = -1.35, BALDES = 40;
  p.linha([[-1.6, 0, CHAO], [1.6, 0, CHAO]], COR.apagado, 2); for (const f of [0, 0.2, 0.4, 0.6, 0.8]) p.rotulo(`${Math.round(100 * f)}%`, [X(f), 0, CHAO - 0.13]);
  p.rotulo('perdas em 2000 provas como essa', [0, 0, 0.06]);
  const barras = CORES.map((c) => { const o = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.01, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6, depthWrite: false }), BALDES)); o.frustumCulled = false; return o; });
  const hoje = CORES.map((c) => p.linha([], c, 4));
  let semente = 3;
  const rival = p.escolha('LQR contra', Object.keys(CHANCES).filter((n) => n !== 'LQR').map((n) => [n, n]), { valor: 'MPC não linear', aoMudar: contas }), n = p.escolha('Robôs na prova', ['25', '50', '100', '400'].map((v) => [v, v]), { valor: '100', aoMudar: contas });
  p.botao('Sortear outra prova', () => { semente++; sortear(); p.desenhar(); }, { destaque: true });
  const lf = [p.leitura('Faixa de 95% do rival'), p.leitura('Faixa de 95% do LQR')], lt = p.leitura('Provas em que o LQR não vence');
  function sortear() {
    const total = +n.valor, s = sorteador(1000 * semente + total), nomes = [rival.valor, 'LQR'];
    nomes.forEach((nome, i) => {
      const lista = prova(s, CHANCES[nome], total), q = contar(lista), [a, b] = faixa95(q, total); grades[i].pintar(lista, CORES[i]); grades[i].nome.texto(nome); grades[i].placar.texto(`${q} de ${total} perdidos`);
      hoje[i].pontos([[X(q / total), -0.05, CHAO], [X(q / total), -0.05, CHAO + 1.2]]); lf[i](`${br(100 * a, 0)}% a ${br(100 * b, 0)}%`);
    });
  }
  function contas() {
    const total = +n.valor, r = repetirProva(CHANCES[rival.valor], total), passo = Math.max(0.8 / BALDES, 1 / total), k = Math.floor(0.8 / passo + 1e-9), hist = [r.outro, r.lqr].map((l) => { const h = new Array(k + 1).fill(0); l.forEach((q) => { const i = Math.floor(q / total / passo + 1e-9); if (i <= k) h[i]++; }); return h; }), topo = Math.max(...hist.flat());
    hist.forEach((h, i) => { barras[i].count = Math.min(BALDES, h.length); for (let j = 0; j < barras[i].count; j++) { const alt = Math.max(0.001, (1.1 * h[j]) / topo); barras[i].setMatrixAt(j, mat.makeScale(3.2 * (passo / 0.8) * 0.9, 1, alt).setPosition(X((j + 0.5) * passo), 0.02 * i, CHAO + alt / 2)); } barras[i].instanceMatrix.needsUpdate = true; });
    lt(r.trocou < 0.0005 ? 'nenhuma em 2000' : `${br(100 * r.trocou, 1)}%`); sortear(); p.desenhar();
  }
  p.inicio(() => {}); contas();
}
export const estatica = true;
