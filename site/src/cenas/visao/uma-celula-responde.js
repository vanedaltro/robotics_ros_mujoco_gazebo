import { br } from '../palco.js';
import { NOMES, abrir, carregar, contorno, fotos, iou, passar, quadro } from './_yolo.js';

export const descricao = 'O leitor escolhe uma célula da grade. À direita aparecem os 7 números que a última camada responde ali, e na foto, a caixa que eles descrevem. Um quadrado amarelo mostra quanto da foto cada camada enxerga.';
export const dica = 'Leve a célula para cima de um objeto e depois para o vazio: a confiança cai, mas a caixa continua lá, sem ninguém cobrar. Mude a camada para ver o campo de visão crescer de 3 para 49 pixels.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0], proporcao: 1.75 };
export const estatica = true;

const VE = [3, 5, 9, 17, 33, 49, 49], ROTULOS = ['x', 'y', '√largura', '√altura', 'confiança', 'copo', 'caixa'], L = 2.5, CX = -1.32, X0 = 1.45, ESCALA = 0.62;
export default function (p) {
  const { COR, THREE } = p, rede = carregar('v1'), fundo = quadro(p, 64, L); fundo.position.x = CX;
  for (let k = 0; k <= 8; k++) { const q = -L / 2 + (k * L) / 8; p.linha([[CX + q, -0.01, -L / 2], [CX + q, -0.01, L / 2]], COR.risco, 1); p.linha([[CX - L / 2, -0.01, q], [CX + L / 2, -0.01, q]], COR.risco, 1); }
  const campo = p.linha([], COR.amarelo, 2.5), celula = p.linha([], COR.claro, 4), caixa = p.linha([], COR.turquesa, 4), centro = p.bola(0.05, COR.claro);
  p.linha([[X0, 0, -1.2], [X0, 0, 1.2]], COR.risco, 1.5);
  const barras = ROTULOS.map((nome, k) => { const z = 1.05 - 0.35 * k, b = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.15), new THREE.MeshBasicMaterial({ color: k < 4 ? COR.turquesa : k === 4 ? COR.amarelo : COR.laranja, side: 2 }))); b.rotation.x = Math.PI / 2; b.position.z = z; p.rotulo(nome, [0.62, 0, z], COR.claro); return { b, n: p.rotulo('', [2.45, 0, z], COR.apagado) }; });

  let qual = 0; const de = { min: 0, max: 7, passo: 1, aoMudar: mostrar };
  const col = p.faixa('Coluna', { ...de, valor: 3 }), lin = p.faixa('Linha', { ...de, valor: 1 }), cam = p.faixa('Camada', { min: 1, max: 7, passo: 1, valor: 7, aoMudar: mostrar });
  p.botao('Outra foto', () => { qual = (qual + 1) % fotos.length; mostrar(); }, { destaque: true });
  const lc = p.leitura('Caixa, em pixels'), ld = p.leitura('A rede diz'), ll = p.leitura('A loss cobra aqui');
  function mostrar() {
    const { foto, objetos } = fotos[qual], r = abrir(passar(rede, foto).at(-1).x)[8 * lin.valor + col.valor], dono = objetos.find((o) => Math.floor(o[1] / 8) === col.valor && Math.floor(o[2] / 8) === lin.valor), meio = [8 * col.valor + 4, 8 * lin.valor + 4];
    fundo.pintar((l, c) => { const v = 0.85 * foto[64 * l + c]; return [v, v, v]; });
    const v = VE[cam.valor - 1]; campo.pontos(contorno([...meio, v, v], CX, 0, L, -0.03)); celula.pontos(contorno([...meio, 8, 8], CX, 0, L, -0.04));
    caixa.material.color.setHex(r.classe ? COR.laranja : COR.turquesa); caixa.material.transparent = true; caixa.material.opacity = Math.min(1, Math.max(0.3, r.nota)); caixa.pontos(contorno(r.caixa, CX, 0, L, -0.05)); centro.position.set(CX + ((r.caixa[0] - 32) * L) / 64, -0.1, ((32 - r.caixa[1]) * L) / 64);
    barras.forEach(({ b, n }, k) => { const w = Math.max(-0.5, Math.min(1.2, r.s[k])) * ESCALA; b.scale.x = Math.max(0.008, Math.abs(w)); b.position.x = X0 + w / 2; n.texto(br(r.s[k], 2)); });
    lc(`${br(r.caixa[2], 0)} × ${br(r.caixa[3], 0)}`); ld(r.nota > 0.4 ? `${NOMES[r.classe]}, nota ${br(r.nota, 2)}` : `nada, nota ${br(Math.max(0, r.nota), 2)}`); ll(dono ? `tudo (IoU ${br(iou(r.caixa, dono.slice(1)), 2)})` : 'só a confiança'); p.desenhar();
  }
  mostrar();
}
