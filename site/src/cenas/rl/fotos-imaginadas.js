import { br } from '../palco.js';
import { FILMES } from './_sonhos.js';

export const descricao = 'Duas telas de 24 por 24 pontos com um pêndulo. A da esquerda é a câmera de verdade. A da direita é uma rede que viu só as duas primeiras fotos e imagina as seguintes, sabendo apenas os comandos do motor. No começo são iguais; depois de uns 40 quadros o sonho se separa da realidade.';
export const dica = 'Olhe a massa nas duas telas e o erro subindo. A rede não recebe mais nenhuma foto depois da segunda.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0.05], proporcao: 1.75 };

const L = 24, R = 17;
/** A câmera: o mesmo desenho do imagens.py. */
export function foto(phi, saida) {
  const f = 1.6 * phi, bx = L / 2 - 0.5, by = L - 2, px = bx + R * Math.sin(f), py = by - R * Math.cos(f);
  for (let y = 0, k = 0; y < L; y++) for (let x = 0; x < L; x++, k++) { const t = Math.max(0, Math.min(1, ((x - bx) * (px - bx) + (y - by) * (py - by)) / R ** 2)), h = Math.exp(-((x - bx - t * (px - bx)) ** 2 + (y - by - t * (py - by)) ** 2) / 0.8); saida[k] = Math.max(0.6 * h, Math.exp(-((x - px) ** 2 + (y - py) ** 2) / 6)); }
  return saida;
}
export default function (p) {
  const { COR, THREE } = p, valores = new Float32Array(L * L), tela = (x, cor) => {
    const pix = new Uint8Array(4 * L * L), tex = new THREE.DataTexture(pix, L, L); tex.colorSpace = THREE.SRGBColorSpace; p.limpezas.push(() => tex.dispose()); const m = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: tex, side: 2 }))); m.rotation.x = Math.PI / 2; m.position.set(x, 0, 0.12); const c = new THREE.Color(cor).convertLinearToSRGB();
    p.linha([[x - 1.12, 0, -1], [x + 1.12, 0, -1], [x + 1.12, 0, 1.24], [x - 1.12, 0, 1.24], [x - 1.12, 0, -1]], cor, 2);
    return (v) => { for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const k = 4 * ((L - 1 - j) * L + i), b = v[j * L + i]; pix[k] = 18 + 237 * b * c.r; pix[k + 1] = 24 + 231 * b * c.g; pix[k + 2] = 30 + 225 * b * c.b; pix[k + 3] = 255; } tex.needsUpdate = true; };
  };
  const real = tela(-1.2, COR.turquesa), sonho = tela(1.2, COR.laranja); p.rotulo('câmera de verdade', [-1.2, 0, -1.25], COR.turquesa); p.rotulo('imaginado', [1.2, 0, -1.25], COR.laranja);
  let qual = 0, t; p.botao('Outra partida', () => { qual = (qual + 1) % FILMES.length; p.recomecar(); }, { destaque: true }); const lf = p.leitura('Fotos imaginadas'), le = p.leitura('Erro do sonho');
  function mostrar() { const F = FILMES[qual], k = Math.min(F.fotos.length, Math.floor(t * 12)); real(foto(F.real[k], valores)); if (k) sonho(Array.from(F.fotos[k - 1], (c) => parseInt(c, 16) / 15)); else sonho(foto(F.real[0], valores)); lf(`${k}`); le(k ? `${br((Math.abs(F.real[k] - F.lido[k]) * 180) / Math.PI, 1)}°` : '—'); }
  p.inicio(() => { t = 0; mostrar(); }); p.quadro((_, dt) => { if (dt <= 0) return; t += dt; if (t > 7) p.recomecar(); else mostrar(); });
}
