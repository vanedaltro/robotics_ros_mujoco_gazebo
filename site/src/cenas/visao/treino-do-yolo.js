import { br } from '../palco.js';
import { abrir, contorno, filme, fotos, perdaV1, quadro } from './_yolo.js';

export const descricao = 'O mesmo YOLO em 13 momentos do treino, olhando uma foto que ele nunca viu. À esquerda, as caixas que ele propõe. À direita, cinco barras com as cinco partes da loss.';
export const dica = 'Pare na volta 100: quase nenhuma caixa forte, porque dizer "não há nada" já evita muita bronca. Depois o centro acerta, e só então a confiança sobe.';
export const opcoes = { plano: true, altura: 3, alvo: [0, 0, 0], proporcao: 1.75 };

const PARTES = ['centro', 'tamanho', 'tem objeto', 'célula vazia', 'classe'], L = 2.3, CX = -1.35, TETO = 3;
export default function (p) {
  const { COR, THREE } = p, cores = [COR.turquesa, COR.laranja], fundo = quadro(p, 64, L); fundo.position.x = CX;
  const caixas = Array.from({ length: 64 }, () => { const l = p.linha([], COR.turquesa, 3); l.material.transparent = true; return l; }), certas = [0, 1, 2].map(() => p.linha([], COR.claro, 1.5));
  const barras = PARTES.map((nome, k) => { const z = 0.92 - 0.46 * k, b = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.15), new THREE.MeshBasicMaterial({ color: k === 3 ? COR.laranja : COR.turquesa }))); b.rotation.x = Math.PI / 2; b.position.z = z - 0.12; p.rotulo(nome, [0.75, 0, z + 0.09], COR.claro); return { b, r: p.rotulo('', [2.2, 0, z + 0.09], COR.apagado) }; });

  let qual = 0, auto = true;
  const momento = p.faixa('Momento', { min: 1, max: 13, passo: 1, valor: 1, aoMudar: () => { auto = false; mostrar(); } });
  p.botao('Outra foto', () => { qual = 1 - qual; mostrar(); }, { destaque: true });
  const lv = p.leitura('Volta do treino'), lt = p.leitura('Loss desta foto'), lc = p.leitura('Caixas com nota > 0,4');
  function mostrar() {
    const { volta, saidas } = filme[momento.valor - 1], { foto, objetos } = fotos[qual], r = abrir(saidas[qual]), perdas = perdaV1(saidas[qual], objetos);
    fundo.pintar((l, c) => { const v = 0.8 * foto[64 * l + c]; return [v, v, v]; }); objetos.forEach((o, k) => certas[k].pontos(contorno(o.slice(1), CX, 0, L, -0.02)));
    r.forEach((c, k) => { const f = Math.min(1, Math.max(0, c.nota)); caixas[k].material.color.setHex(cores[c.classe]); caixas[k].material.opacity = f > 0.4 ? 1 : 0.05 + f; caixas[k].pontos(contorno(c.caixa, CX, 0, L, -0.04)); });
    barras.forEach(({ b, r: n }, k) => { const w = Math.max(0.01, 2 * Math.min(1, perdas[k] / TETO)); b.scale.x = w; b.position.x = 0.4 + w / 2; n.texto(`${br(perdas[k], 2)}${perdas[k] > TETO ? ' →' : ''}`); });
    lv(br(volta, 0)); lt(br(perdas.reduce((a, b) => a + b), 2)); lc(br(r.filter((c) => c.nota > 0.4).length, 0));
  }
  p.inicio(() => { auto = true; momento.definir(1); mostrar(); });
  p.quadro((t, dt) => { if (!auto || dt === 0) return; const k = Math.min(13, 1 + Math.floor(t / 1.3)); if (k !== momento.valor) { momento.definir(k); mostrar(); } });
}
