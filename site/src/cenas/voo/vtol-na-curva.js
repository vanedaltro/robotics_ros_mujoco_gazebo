import { br } from '../palco.js';
import { GRAU, montarAviao } from './_comum.js';
import { giroNoPalco, montarVtol, noPalco, rolagemDe, voar } from './_vtol.js';

export const descricao = 'O VTOL voa a missão inteira: acelera, faz a curva para a direita no meio de uma rajada, freia e paira. A linha turquesa é o caminho pedido, e a laranja é o caminho voado. A câmera anda com o avião.';
export const dica = 'Tire a inclinação e veja o avião apontar para a direita e continuar derrapando para fora da curva. O filme corre no dobro da velocidade.';
export const opcoes = { camera: [-6.2, 2, 4.6], alvo: [1.2, -0.4, 0], proporcao: 1.35 };

export default function (p) {
  const { THREE, COR } = p, aviao = montarAviao(p), girar = montarVtol(p, aviao), N = 11, LADO = 3;
  aviao.grupo.scale.setScalar(0.9);
  const pedido = p.linha([], COR.turquesa, 4), voado = p.linha([], COR.laranja, 4), vento = p.seta([0, 0, 0], [0, -1, 0], COR.azul, 0.09), nVento = p.rotulo('rajada', [0, 0, 0], COR.azul), alvo = p.bola(0.12, COR.turquesa);
  // Chão: pontos a cada 3 m, 2,5 m abaixo, que correm para trás.
  const chao = p.adicionar(new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 10), new THREE.MeshBasicMaterial({ color: COR.risco }), N * N)), M = new THREE.Matrix4(); chao.frustumCulled = false;
  let inclina = true, diario, t, pior;
  const rajada = p.faixa('Rajada para leste', { min: 0, max: 3, passo: 0.5, valor: 1, unidade: 'm/s', aoMudar: () => p.recomecar() });
  const chave = p.botao('Proibir de inclinar', () => { inclina = !inclina; chave.textContent = inclina ? 'Proibir de inclinar' : 'Deixar inclinar'; p.recomecar(); }, { destaque: true });
  const lt = p.leitura('Tempo'), lv = p.leitura('Velocidade'), lr = p.leitura('Rolagem'), le = p.leitura('Fora do caminho'), lp = p.leitura('Pior até aqui');
  const etapa = (s) => (s < 3 ? 'paira' : s < 15 ? 'acelera' : s < 16 ? 'cruza' : s < 26 ? 'curva' : s < 27 ? 'cruza' : s < 41 ? 'freia' : 'paira');
  p.inicio(() => { diario = voar({ rajada: rajada.valor, inclina }); t = 2; pior = 0; });
  p.quadro((_, dt) => {
    t += 2 * Math.max(0, dt); if (t > 45.9) { t = 2; pior = 0; }
    const k = Math.min(diario.length - 1, Math.floor(t / 0.05)), prox = diario[Math.min(k + 1, diario.length - 1)], d = diario[k], u = t / 0.05 - k, mistura = (a, b) => a.map((v, i) => v + u * (b[i] - v));
    const eu = noPalco(mistura(d.p, prox.p)), certo = noPalco(mistura(d.pedida, prox.pedida)), rel = (q) => { const s = noPalco(q); return [s[0] - eu[0], s[1] - eu[1], s[2] - eu[2]]; }, perto = (q) => Math.hypot(q[0], q[1]) < 12;
    const erro = Math.hypot(...certo.map((v, i) => v - eu[i])); pior = Math.max(pior, erro);
    aviao.grupo.quaternion.set(...giroNoPalco(d.q)); aviao.helice.rotation.x += 14 * dt; girar(dt, d.rotores);
    const tira = (de, ate, campo) => { const r = []; for (let i = Math.max(0, de); i < Math.min(diario.length, ate); i += 2) { const q = rel(diario[i][campo]); if (perto(q)) r.push(q); } return r; };
    pedido.pontos(tira(k - 160, k + 160, 'pedida')); voado.pontos([...tira(k - 160, k, 'p'), [0, 0, 0]]); alvo.position.set(...certo.map((v, i) => v - eu[i]));
    const sopra = d.vento; vento.visible = nVento.visible = sopra > 0.05; vento.mover([1, 2.6, 0.6], [1, 2.6 - 0.5 - 0.8 * sopra, 0.6]); nVento.position.set(1, 2.7, 0.95);
    for (let i = 0; i < N * N; i++) chao.setMatrixAt(i, M.makeTranslation(((i % N) - 5) * LADO - (((eu[0] % LADO) + LADO) % LADO), (Math.floor(i / N) - 5) * LADO - (((eu[1] % LADO) + LADO) % LADO), -2.5)); chao.instanceMatrix.needsUpdate = true;
    lt(`${br(t, 0)} s (${etapa(t)})`); lv(`${br(d.V, 1)} m/s`); lr(`${br(rolagemDe(d.q) / GRAU, 1)}°`); le(`${br(erro, 2)} m`); lp(`${br(pior, 2)} m`);
  });
}
