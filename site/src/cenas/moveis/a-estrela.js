import { br } from '../palco.js';

export const descricao = 'Uma grade de 22 por 15 células com duas paredes. A busca abre células a partir da partida até achar a meta, e a rota mais curta aparece.';
export const dica = 'Clique ou toque em uma célula para pôr ou tirar um obstáculo. As células acesas são as que a busca precisou abrir, na ordem em que abriu.';
export const opcoes = { proporcao: 1.45, camera: [10.5, -10.5, 18.5], alvo: [10.5, 6.6, 0] };

const COLUNAS = 22, LINHAS = 15, PARTIDA = [1, 2], META = [20, 12], POR_SEGUNDO = 90;
const chave = (c, l) => l * COLUNAS + c, coluna = (k) => k % COLUNAS, linha = (k) => Math.floor(k / COLUNAS);
const INICIO = chave(...PARTIDA), FIM = chave(...META);
const paredeDoLivro = (c, l) => (c >= 6 && c <= 8 && l <= 10) || (c >= 13 && c <= 15 && l >= 5);

/** A mesma busca do capítulo. Empates: menor custo, depois menor coluna e menor linha, como nas tuplas do Python. */
function buscar(parede, previsao) {
  const custo = new Map([[INICIO, 0]]), veioDe = new Map(), abertas = [];
  const antes = (a, b) => a.f - b.f || a.g - b.g || coluna(a.k) - coluna(b.k) || linha(a.k) - linha(b.k);
  let fila = [{ f: previsao(INICIO), g: 0, k: INICIO }];
  while (fila.length) {
    const atual = fila.reduce((a, b) => (antes(a, b) <= 0 ? a : b));
    fila = fila.filter((e) => e !== atual);
    if (atual.g > custo.get(atual.k)) continue;
    abertas.push(atual.k);
    if (atual.k === FIM) break;
    for (const [dc, dl] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const c = coluna(atual.k) + dc, l = linha(atual.k) + dl, k = chave(c, l), g = atual.g + 1;
      if (c < 0 || c >= COLUNAS || l < 0 || l >= LINHAS || parede[k] || g >= (custo.get(k) ?? Infinity)) continue;
      custo.set(k, g); veioDe.set(k, atual.k); fila.push({ f: g + previsao(k), g, k });
    }
  }
  if (!custo.has(FIM)) return { abertas, rota: [] };
  const rota = [FIM];
  while (rota[0] !== INICIO) rota.unshift(veioDe.get(rota[0]));
  return { abertas, rota };
}

export default function (p) {
  const { THREE, COR } = p, total = COLUNAS * LINHAS;
  const celulas = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 0.92, 1), p.material(0xffffff), total));
  const rota = p.linha([], COR.laranja, 6), robo = p.bola(0.36, COR.laranja);
  const marcas = [[PARTIDA, 'partida'], [META, 'meta']].map(([[c, l], nome]) => p.rotulo(nome, [c, l, 1.3]));
  marcas[0].center.set(0.25, 0.5);
  marcas[1].element.style.color = '#ffd166';

  let parede = Array.from({ length: total }, (_, k) => paredeDoLivro(coluna(k), linha(k))), guloso = true, busca;
  const h = (k) => (guloso ? Math.abs(META[0] - coluna(k)) + Math.abs(META[1] - linha(k)) : 0);
  const trocar = p.botao('Usar Dijkstra', () => { guloso = !guloso; trocar.textContent = guloso ? 'Usar Dijkstra' : 'Usar A*'; p.recomecar(); }, { destaque: true });
  p.botao('Furar a primeira parede', () => { for (const c of [6, 7, 8]) parede[chave(c, 3)] = false; p.recomecar(); });
  p.botao('Voltar ao mapa do livro', () => { parede = parede.map((_, k) => paredeDoLivro(coluna(k), linha(k))); p.recomecar(); });
  const lerP = p.leitura('Rota'), lerA = p.leitura('Células abertas');

  const matriz = new THREE.Matrix4(), cor = new THREE.Color(), base = new THREE.Color(COR.chao), aberta = new THREE.Color(COR.turquesa).multiplyScalar(0.55), claro = new THREE.Color(COR.apagado), meta = new THREE.Color(COR.amarelo);
  p.inicio(() => { busca = buscar(parede, h); });
  p.quadro((t) => {
    const n = Math.min(busca.abertas.length, Math.floor(t * POR_SEGUNDO)), pronta = n === busca.abertas.length, visto = new Set(busca.abertas.slice(0, n));
    for (let k = 0; k < total; k++) {
      const alto = parede[k] ? 1 : 0.12;
      matriz.makeScale(1, 1, alto).setPosition(coluna(k), linha(k), alto / 2); celulas.setMatrixAt(k, matriz);
      celulas.setColorAt(k, cor.copy(k === FIM ? meta : parede[k] ? claro : visto.has(k) ? aberta : base));
    }
    celulas.instanceMatrix.needsUpdate = celulas.instanceColor.needsUpdate = true;
    const pontos = pronta ? busca.rota.map((k) => [coluna(k), linha(k), 0.25]) : [];
    rota.pontos(pontos);
    // Depois da busca, o robô percorre a rota.
    const s = pronta && pontos.length ? Math.min(pontos.length - 1, Math.max(0, t - busca.abertas.length / POR_SEGUNDO - 0.6) * 9) : 0, i = Math.floor(s), a = pontos[i] ?? PARTIDA, b = pontos[i + 1] ?? a;
    robo.position.set(a[0] + (b[0] - a[0]) * (s - i), a[1] + (b[1] - a[1]) * (s - i), 0.45);
    lerA(String(n));
    lerP(!pronta ? 'procurando' : pontos.length ? `${pontos.length - 1} passos, ${br(0.3 * (pontos.length - 1), 1)} m` : 'não existe');
  });

  // Um toque curto muda a célula; arrastar continua girando a câmera.
  const tela = p.desenhista.domElement, raio = new THREE.Raycaster(), alvo = new THREE.Vector2();
  let desceu = [0, 0];
  const descer = (e) => { desceu = [e.clientX, e.clientY]; };
  const clicar = (e) => {
    if (Math.hypot(e.clientX - desceu[0], e.clientY - desceu[1]) > 6) return;
    const q = tela.getBoundingClientRect();
    raio.setFromCamera(alvo.set(((e.clientX - q.left) / q.width) * 2 - 1, 1 - ((e.clientY - q.top) / q.height) * 2), p.camera);
    celulas.computeBoundingSphere();
    const k = raio.intersectObject(celulas)[0]?.instanceId;
    if (k === undefined || k === INICIO || k === FIM) return;
    parede[k] = !parede[k]; p.recomecar();
  };
  tela.addEventListener('pointerdown', descer); tela.addEventListener('click', clicar);
  p.limpezas.push(() => { tela.removeEventListener('pointerdown', descer); tela.removeEventListener('click', clicar); });
}
