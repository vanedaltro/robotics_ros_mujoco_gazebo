import { ATOLEIRO, LETRAS } from './_sonhos.js';

export const descricao = 'Um mapa visto de cima com um atoleiro no meio. O robô gravou passeios que dão a volta. No sonho, em laranja, ele corta caminho pelo meio e chega. De verdade, em turquesa, ele atola. O azul mostra onde as redes discordam.';
export const dica = 'Aumente o medo da dúvida e veja o plano dar a volta. Ou deixe em zero e aperte "Aprender com a tentativa": o atoleiro entra no modelo.';
export const opcoes = { plano: true, altura: 4.3, alvo: [0, 0, 0], proporcao: 1.3 };

const NX = 53, NY = 41, MEDOS = ['0', '5', '20'];
export default function (p) {
  const { COR, THREE } = p, pix = new Uint8Array(4 * NX * NY), tex = new THREE.DataTexture(pix, NX, NY); tex.colorSpace = THREE.SRGBColorSpace; p.limpezas.push(() => tex.dispose()); const chao = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4), new THREE.MeshBasicMaterial({ map: tex, side: 2 }))); chao.rotation.x = Math.PI / 2; chao.position.y = 0.3;
  const roda = (r, x, cor, larg) => p.linha(Array.from({ length: 49 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 24), 0.05, r * Math.sin((i * Math.PI) / 24)]), cor, larg); roda(0.7, 0, COR.vermelho, 3); roda(0.3, 2, COR.claro, 2); p.rotulo('atoleiro', [0, -0.3, -0.88], COR.vermelho); p.rotulo('meta', [2, -0.3, -0.48], COR.claro); p.rotulo('saída', [-2, -0.3, -0.45], COR.claro);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(ATOLEIRO.gravado.flatMap(([x, y]) => [x, 0.15, y]), 3)); p.adicionar(new THREE.Points(geo, new THREE.PointsMaterial({ color: COR.apagado, size: 3, sizeAttenuation: false })));
  const N = 5, sonho = Array.from({ length: N }, () => p.linha([], COR.laranja, 2.5)), real = sonho.map(() => p.linha([], COR.turquesa, 3)), bs = sonho.map(() => p.bola(0.06, COR.laranja)), br1 = sonho.map(() => p.bola(0.07, COR.turquesa)); let medo = 0, volta = 0, t;
  const b1 = p.botao('Medo da dúvida: 0', () => { medo = (medo + 1) % 3; volta = 0; nomes(); p.recomecar(); }, { destaque: true }), b2 = p.botao('Aprender com a tentativa', () => { volta = 1 - volta; nomes(); p.recomecar(); }), ls = p.leitura('Chegam no sonho'), lr = p.leitura('Chegam de verdade'); function nomes() { b1.textContent = `Medo da dúvida: ${MEDOS[medo]}`; b2.textContent = volta ? 'Esquecer a tentativa' : 'Aprender com a tentativa'; }
  const cena = () => ATOLEIRO.medos[MEDOS[medo]][volta];
  function mostrar() { const c = cena(), k = Math.min(60, Math.floor(t * 12)); for (let i = 0; i < N; i++) { const a = c.sonho[i].slice(0, k + 1), b = c.real[i].slice(0, k + 1), P = (y) => ([x, z]) => [x, y, z]; sonho[i].pontos(a.map(P(-0.05))); real[i].pontos(b.map(P(-0.1))); bs[i].position.set(a[k][0], -0.12, a[k][1]); br1[i].position.set(b[k][0], -0.15, b[k][1]); } }
  p.inicio(() => { const c = cena(); for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const d = LETRAS.indexOf(c.duvida[i * NY + j]) / 80; pix.set([18 + 30 * d, 26 + 70 * d, 32 + 160 * d, 255], 4 * (j * NX + i)); } tex.needsUpdate = true; ls(`${c.chegam[0]} de 20`); lr(`${c.chegam[1]} de 20`); t = 0; mostrar(); });
  p.quadro((_, dt) => { if (dt <= 0) return; t += dt; if (t > 7) p.recomecar(); else mostrar(); });
}
