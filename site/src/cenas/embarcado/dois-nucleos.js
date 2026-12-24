import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { etiqueta } from './_comum.js';

export const descricao = 'Duas faixas de tempo, uma por núcleo do ESP32. Blocos turquesa são o controle, que precisa terminar antes da próxima marca de 8 ms. Blocos azuis são o Wi-Fi e cinzas são a tela. Quando o controle termina tarde, o bloco fica vermelho.';
export const dica = 'O controle começa no lugar bom. Mude-o para o núcleo 0, junto do Wi-Fi, e conte os atrasos. Depois volte e tire a prioridade dele: quem atrapalha agora é a tela.';
export const opcoes = { plano: true, altura: 4.6, alvo: [0, 0, 0], proporcao: 1.8 };

const H = 0.25, JANELA = 80, PRAZO = 8, X = (ms) => -3.3 + (6.9 * ms) / JANELA; // ms
const CPU = [0.95, -0.55];

export default function (p) {
  const { COR, THREE } = p, cores = { controle: new THREE.Color(COR.turquesa), wifi: new THREE.Color(COR.azul), tela: new THREE.Color(COR.risco), tarde: new THREE.Color(COR.vermelho) };
  CPU.forEach((z, i) => { p.linha([[X(0), 0, z - 0.4], [X(JANELA), 0, z - 0.4]], COR.risco, 2); etiqueta(p, `núcleo ${i}`, [X(0), 0, z + 0.62], COR.claro); });
  for (let t = 0; t <= JANELA; t += PRAZO) p.linha([[X(t), 0.5, -1.05], [X(t), 0.5, 1.45]], COR.laranja, 1, { tracejada: true });
  p.rotulo('a cada 8 ms, o motor espera uma ordem nova', [0.1, 0, -1.4], COR.laranja);
  [['controle', COR.turquesa, -2.3], ['Wi-Fi', COR.azul, -0.2], ['tela e textos', COR.apagado, 1.9]].forEach(([n, c, x]) => { p.caixote(0.16, 0.01, 0.16, c).position.set(x - 0.75, 0, -1.9); etiqueta(p, n, [x - 0.6, 0, -1.9], c); });
  const N = Math.round(JANELA / H), malha = [0, 1].map(() => { const m = p.adicionar(new THREE.InstancedMesh(new THREE.PlaneGeometry((6.9 / N) * 1.02, 0.72), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N)); m.frustumCulled = false; return m; });
  const M = new THREE.Matrix4(), giro = new THREE.Matrix4().makeRotationX(Math.PI / 2), agulha = p.linha([], COR.claro, 2);

  let nucleo = 1, alta = true, sorte, tarefas, k, feitas, atrasos, pior, historia, resto;
  const bn = p.botao('Pôr o controle no núcleo 0', () => { nucleo = 1 - nucleo; bn.textContent = `Pôr o controle no núcleo ${1 - nucleo}`; p.recomecar(); }, { destaque: true });
  const bp = p.botao('Tirar a prioridade', () => { alta = !alta; bp.textContent = alta ? 'Tirar a prioridade' : 'Dar prioridade'; p.recomecar(); });
  const ld = p.leitura('Decisões'), la = p.leitura('Atrasadas'), lp = p.leitura('A pior terminou em');
  p.inicio(() => {
    sorte = sorteador(3); k = feitas = atrasos = pior = resto = 0; historia = [new Array(N).fill(null), new Array(N).fill(null)];
    // pedida: hora em que a decisão atual deveria começar.
    tarefas = { wifi: { cpu: 0, prio: 23, falta: 0, proxima: 5 }, controle: { cpu: nucleo, prio: alta ? 10 : 0, falta: 0, pedida: -PRAZO }, tela: { cpu: 1, prio: 1, falta: 0, proxima: 3 } };
  });
  /** Um instante de H ms: solta as tarefas da hora e, em cada núcleo, roda a de maior prioridade. */
  function instante() {
    const t = k * H, { controle, wifi, tela } = tarefas, i = k % N;
    if (controle.falta <= 0 && t >= controle.pedida + PRAZO) { controle.pedida += PRAZO; controle.falta = 2.5; }
    if (t >= wifi.proxima) { wifi.falta += sorte.uniforme(1, 9); wifi.proxima = t + sorte.uniforme(8, 26); }
    if (t >= tela.proxima) { tela.falta += 11; tela.proxima += 34; }
    if (i === 0) historia = [new Array(N).fill(null), new Array(N).fill(null)];
    for (const cpu of [0, 1]) {
      const [nome, q] = Object.entries(tarefas).filter(([, v]) => v.cpu === cpu && v.falta > 1e-9).sort((a, b) => b[1].prio - a[1].prio)[0] ?? [];
      if (!q) continue;
      const gasto = t + H - controle.pedida; q.falta -= H; historia[cpu][i] = nome === 'controle' && gasto > PRAZO ? 'tarde' : nome;
      if (nome === 'controle' && q.falta <= 1e-9) { q.falta = 0; feitas++; atrasos += gasto > PRAZO; pior = Math.max(pior, gasto); }
    }
    k++;
  }
  p.quadro((_, dt) => {
    for (resto += dt * 16; resto >= H; resto -= H) instante(); // 16 ms do chip por segundo de tela
    malha.forEach((m, cpu) => {
      let n = 0;
      historia[cpu].forEach((nome, i) => { if (!nome) return; M.copy(giro).setPosition(X((i + 0.5) * H), 0, CPU[cpu]); m.setMatrixAt(n, M); m.setColorAt(n++, cores[nome]); });
      m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
    const x = X((k % N) * H); agulha.pontos([[x, -0.2, -1.05], [x, -0.2, 1.45]]);
    ld(`${feitas}`); la(`${atrasos}`); lp(pior ? `${br(pior, 1)} ms` : '—');
  });
}
