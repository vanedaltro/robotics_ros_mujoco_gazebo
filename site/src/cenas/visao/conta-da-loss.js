import { br } from '../palco.js';
import { contorno, iou, quadro } from './_yolo.js';

export const descricao = 'À esquerda, um copo na grade de 8 por 8 e a caixa que a rede propõe. À direita, cinco barras: quanto cada parte da loss de 2015 está cobrando por essa resposta.';
export const dica = 'Zere o erro do centro e o da largura e veja a loss quase não cair: quem mais pesa são as 63 células vazias. Depois ponha a confiança delas em zero.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0], proporcao: 1.75 };
export const estatica = true;

export const COPO = [43, 21, 16, 16], LINHA = 2, COLUNA = 5, VAZIAS = 63;
/** As cinco cobranças do YOLOv1 para um copo só. A nota de tipo fica em 0,8 e 0,1, como na tabela. */
export function cobrar({ x, raiz, conf, vazia }) {
  const caixa = [8 * (COLUNA + x), 8 * (LINHA + 0.625), 64 * raiz ** 2, 16], sobra = iou(caixa, COPO);
  return { caixa, sobra, partes: [5 * (x - 0.375) ** 2, 5 * (raiz - 0.5) ** 2, (conf - sobra) ** 2, 0.5 * VAZIAS * vazia ** 2, 0.2 ** 2 + 0.1 ** 2] };
}

const L = 2.5, CX = -1.32, X0 = 1.28, TETO = 0.8, LARGO = 0.72;
export default function (p) {
  const { COR, THREE } = p, fundo = quadro(p, 64, L); fundo.position.x = CX;
  fundo.pintar((l, c) => { const r = Math.hypot(c + 0.5 - COPO[0], l + 0.5 - COPO[1]), v = r < 5.2 ? 0.27 : r < 8 ? 0.75 : 0.25; return [v, v, v]; });
  for (let k = 0; k <= 8; k++) { const q = -L / 2 + (k * L) / 8; p.linha([[CX + q, -0.01, -L / 2], [CX + q, -0.01, L / 2]], COR.risco, 1); p.linha([[CX - L / 2, -0.01, q], [CX + L / 2, -0.01, q]], COR.risco, 1); }
  p.linha(contorno([44, 20, 8, 8], CX, 0, L, -0.02), COR.claro, 3);
  p.linha(contorno(COPO, CX, 0, L, -0.03), COR.turquesa, 3); p.rotulo('certa', [CX + ((43 - 32) * L) / 64, 0, ((32 - 33) * L) / 64], COR.turquesa);
  const caixa = p.linha([], COR.laranja, 4), centro = p.bola(0.05, COR.laranja);
  p.linha([[X0, 0, -1.2], [X0, 0, 1.2]], COR.risco, 1.5);
  const barras = ['centro', 'tamanho', 'objeto', 'vazias', 'tipo'].map((nome, k) => {
    const z = 0.95 - 0.47 * k, b = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.22), new THREE.MeshBasicMaterial({ color: k === 3 ? COR.laranja : COR.turquesa, side: 2 })));
    b.rotation.x = Math.PI / 2; b.position.z = z; p.rotulo(nome, [0.62, 0, z], COR.claro); return { b, z, n: p.rotulo('', [0, 0, z], COR.claro) };
  });

  const x = p.faixa('x do centro (certo: 0,375)', { min: 0, max: 1, passo: 0.005, valor: 0.5, casas: 3, aoMudar: mostrar });
  const raiz = p.faixa('√largura (certo: 0,5)', { min: 0.2, max: 0.9, passo: 0.01, valor: 0.6, aoMudar: mostrar });
  const conf = p.faixa('Confiança na célula do copo', { min: 0, max: 1, passo: 0.01, valor: 0.7, aoMudar: mostrar });
  const vazia = p.faixa('Confiança nas 63 vazias', { min: 0, max: 0.5, passo: 0.01, valor: 0.1, aoMudar: mostrar });
  const lt = p.leitura('Loss total'), li = p.leitura('IoU da caixa');
  function mostrar() {
    const r = cobrar({ x: x.valor, raiz: raiz.valor, conf: conf.valor, vazia: vazia.valor });
    caixa.pontos(contorno(r.caixa, CX, 0, L, -0.05)); centro.position.set(CX + ((r.caixa[0] - 32) * L) / 64, -0.1, ((32 - r.caixa[1]) * L) / 64);
    barras.forEach(({ b, n, z }, k) => { const v = r.partes[k], w = Math.max(0.008, LARGO * Math.min(1, v / TETO)); b.scale.x = w; b.position.x = X0 + w / 2; n.texto(br(v, 3)); n.position.set(X0 + w + 0.31, 0, z); });
    lt(br(r.partes.reduce((a, b) => a + b), 3)); li(br(r.sobra, 2)); p.desenhar();
  }
  mostrar();
}
