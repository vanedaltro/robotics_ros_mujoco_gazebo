import { br } from '../palco.js';
import { ALTURA, LARGURA, carregarRede, lerCaixas, notas, rodarRede } from './_rede-gente.js';

export const descricao = 'Uma câmera olha para um boneco em uma sala. Ao lado, a foto de 128 por 96 em cinza que a rede recebe, com uma caixa em volta do que ela acha que é gente. Afastar o boneco faz a nota cair até a caixa sumir.';
export const dica = 'É a mesma rede da placa, com os mesmos inteiros, rodando no seu navegador. Afaste o boneco e veja a nota cair. Depois ligue a sua câmera: a imagem fica no seu computador.';
export const opcoes = { camera: [0.4, -8.9, 3.7], alvo: [0.15, 0, 1.2], proporcao: 1.6, girar: false };

const LIMIAR = 0.48, TELA = { x: 1.35, y: -1.6, z: 1.55, w: 3.6, h: 2.7 };

/** Boneco de 1,75 m, com roupa, cabelo e braços: o bastante para a rede achar que é gente. */
function boneco(p) {
  const { THREE } = p, g = new THREE.Group();
  const peca = (geo, cor, pos, escala = [1, 1, 1], giro = [0, 0, 0]) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.9 })); m.position.set(...pos); m.scale.set(...escala); m.rotation.set(...giro); g.add(m); };
  const cano = (r1, r2, h) => new THREE.CapsuleGeometry((r1 + r2) / 2, h, 6, 16).rotateX(Math.PI / 2), bola = new THREE.SphereGeometry(1, 24, 18);
  const pele = 0xc99a78, camisa = 0x3f6f9c, calca = 0x20262e, cabelo = 0x1d1511;
  for (const s of [-1, 1]) {
    peca(cano(0.075, 0.065, 0.62), calca, [s * 0.1, 0, 0.47]);
    peca(bola, 0x111111, [s * 0.1, -0.05, 0.05], [0.06, 0.13, 0.05]);
    peca(cano(0.05, 0.045, 0.24), camisa, [s * 0.245, 0, 1.24], [1, 1, 1], [0, -s * 0.14, 0]);
    peca(cano(0.036, 0.036, 0.22), pele, [s * 0.285, -0.03, 0.98], [1, 1, 1], [0.12, -s * 0.08, 0]);
    peca(bola, pele, [s * 0.295, -0.06, 0.82], [0.04, 0.045, 0.07]);
    peca(bola, 0x1a1a1a, [s * 0.034, -0.1, 1.635], [0.013, 0.01, 0.009]);
  }
  peca(cano(0.15, 0.15, 0.32), camisa, [0, 0, 1.17], [1.2, 0.75, 1]);
  peca(bola, calca, [0, 0, 0.9], [0.17, 0.12, 0.12]);
  peca(cano(0.05, 0.05, 0.08), pele, [0, 0, 1.48]);
  peca(bola, pele, [0, 0, 1.62], [0.083, 0.1, 0.12]);
  peca(bola, cabelo, [0, 0.025, 1.665], [0.095, 0.105, 0.105]);
  peca(bola, 0x9c6a50, [0, -0.095, 1.565], [0.026, 0.01, 0.008]);
  return p.adicionar(g);
}

/** Geladeira: alta e estreita como uma pessoa, mas não é gente. */
function geladeira(p) {
  const { THREE } = p, g = new THREE.Group();
  const caixa = (t, cor, pos) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...t), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.6 })); m.position.set(...pos); g.add(m); };
  caixa([0.62, 0.6, 1.75], 0xd9dee0, [0, 0, 0.875]); caixa([0.63, 0.02, 0.015], 0x5b666b, [0, -0.3, 1.2]);
  for (const z of [0.95, 1.4]) caixa([0.03, 0.04, 0.3], 0x5b666b, [-0.24, -0.32, z]);
  return p.adicionar(g);
}

export default async function (p) {
  const { COR, THREE } = p, rede = await carregarRede(p.base);
  // Camada 0: a sala, que a câmera da cena fotografa. Camada 1: tela, rótulos e linhas, só para o leitor.
  p.camera.layers.enable(1);
  const soLeitor = (...os) => os.forEach((o) => o.traverse((q) => q.layers.set(1)));
  const sala = new THREE.Group(); p.adicionar(sala);
  const parede = (w, h, cor, pos, giro) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: cor, roughness: 1 })); m.position.set(...pos); m.rotation.set(...giro); sala.add(m); return m; };
  parede(2.2, 11.5, 0x5d5249, [-1.9, 1.4, 0], [0, 0, 0]);
  // Chão largo, parede e quadro só existem para a câmera da cena; para o leitor, tampariam a vista.
  [parede(14, 12, 0x5d5249, [-1.9, 1.6, -0.01], [0, 0, 0]), parede(14, 6, 0xa9a79e, [-1.9, 6.2, 3], [Math.PI / 2, 0, 0]), parede(1.1, 0.8, 0x4b5a55, [0.2, 6.18, 1.9], [Math.PI / 2, 0, 0])].forEach((m) => m.layers.set(2));
  const atores = [boneco(p), geladeira(p)];

  const olho = new THREE.PerspectiveCamera(48, LARGURA / ALTURA, 0.05, 40); olho.up.set(0, 0, 1); olho.layers.enable(2); olho.position.set(-1.9, -3.6, 1.35); olho.lookAt(-1.9, 4, 1.05);
  const corpo = p.caixote(0.2, 0.16, 0.13, COR.laranja), pe = p.linha([[-1.9, -3.68, 0], [-1.9, -3.68, 1.3]], COR.apagado, 4); corpo.position.set(-1.9, -3.7, 1.35);
  const raios = p.linha([], COR.laranja, 1); soLeitor(corpo, pe, raios);

  // Foto: desenha em 256 x 192, tira a média de 2 x 2 e guarda em cinza, como a página da demo.
  const L2 = LARGURA * 2, A2 = ALTURA * 2, alvo = new THREE.WebGLRenderTarget(L2, A2, { samples: 4 }), lidos = new Uint8Array(L2 * A2 * 4), foto = new Uint8Array(LARGURA * ALTURA);
  const lona = Object.assign(document.createElement('canvas'), { width: LARGURA, height: ALTURA }), pincel = lona.getContext('2d', { willReadFrequently: true }), pontos = pincel.createImageData(LARGURA, ALTURA);
  const pano = new THREE.CanvasTexture(lona); pano.colorSpace = THREE.SRGBColorSpace; pano.magFilter = THREE.NearestFilter; pano.generateMipmaps = false; pano.minFilter = THREE.LinearFilter;
  const telao = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(TELA.w, TELA.h).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: pano })));
  telao.position.set(TELA.x, TELA.y, TELA.z);
  const naTela = (x, y) => [TELA.x + (x - 0.5) * TELA.w, TELA.y - 0.02, TELA.z + (0.5 - y) * TELA.h];
  const moldura = (l, c) => l.pontos([[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y1], [c.x0, c.y1], [c.x0, c.y0]].map(([x, y]) => naTela(Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y)))));
  const borda = p.linha([], COR.risco, 2); moldura(borda, { x0: 0, y0: 0, x1: 1, y1: 1 });
  const caixas = Array.from({ length: 4 }, () => ({ l: p.linha([], COR.turquesa, 4), r: p.rotulo('', [0, 0, 0], COR.turquesa) }));
  soLeitor(telao, borda, p.rotulo('o que a rede recebe: 128 × 96, em cinza', [TELA.x, TELA.y, TELA.z - TELA.h / 2 - 0.2], COR.apagado), ...caixas.flatMap(({ l, r }) => [l, r]));

  let ator = 0, video = null, ligando = false, falta = 0;
  const dist = p.faixa('Distância', { min: 1.5, max: 9.5, passo: 0.25, valor: 3, unidade: 'm', casas: 2, aoMudar: () => { falta = 0; } });
  const troca = p.botao('Trocar por uma geladeira', () => { ator = 1 - ator; troca.textContent = ator ? 'Trocar pelo boneco' : 'Trocar por uma geladeira'; falta = 0; });
  const bc = p.botao('Ligar a minha câmera', camera, { destaque: true });
  const ln = p.leitura('Maior nota'), lp = p.leitura('Pessoas'), la = p.leitura('Altura na foto');

  const desligar = () => { video?.srcObject?.getTracks().forEach((t) => t.stop()); video = null; bc.textContent = 'Ligar a minha câmera'; falta = 0; };
  let viva = true; p.limpezas.push(() => { viva = false; desligar(); alvo.dispose(); pano.dispose(); });
  async function camera() {
    if (video) { desligar(); return; }
    if (ligando) return;
    ligando = true; bc.textContent = 'Esperando a permissão…';
    try {
      const v = document.createElement('video'); v.muted = v.playsInline = true;
      v.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      video = v; if (!viva) { desligar(); return; }
      await v.play(); bc.textContent = 'Desligar a câmera'; falta = 0;
    } catch { desligar(); bc.textContent = 'Sem acesso à câmera'; } finally { ligando = false; }
  }

  function fotografar() {
    if (video) {
      const w = Math.min(video.videoWidth, (video.videoHeight * 4) / 3), h = (w * 3) / 4;
      pincel.imageSmoothingQuality = 'high'; pincel.drawImage(video, (video.videoWidth - w) / 2, (video.videoHeight - h) / 2, w, h, 0, 0, LARGURA, ALTURA);
      const d = pincel.getImageData(0, 0, LARGURA, ALTURA).data;
      for (let i = 0; i < foto.length; i++) foto[i] = Math.round(0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]);
      return;
    }
    p.desenhista.setRenderTarget(alvo); p.desenhista.render(p.cena, olho); p.desenhista.readRenderTargetPixels(alvo, 0, 0, L2, A2, lidos); p.desenhista.setRenderTarget(null);
    for (let y = 0; y < ALTURA; y++) for (let x = 0; x < LARGURA; x++) {
      let s = 0;
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = ((A2 - 1 - (2 * y + j)) * L2 + 2 * x + i) * 4; s += 0.299 * lidos[q] + 0.587 * lidos[q + 1] + 0.114 * lidos[q + 2]; }
      foto[y * LARGURA + x] = Math.round(255 * (s / 1020) ** (1 / 2.2));    // o render sai em luz linear; a foto, não
    }
  }

  function olhar() {
    atores.forEach((a, i) => { a.visible = !video && i === ator; a.position.set(-1.9, -3.6 + dist.valor, 0); });
    const alto = (1.75 / dist.valor / (2 * Math.tan((24 * Math.PI) / 180)));
    raios.pontos(video ? [] : [[-1.9, -3.6, 1.35], [-1.9, -3.6 + dist.valor, 1.75], [-1.9, -3.6 + dist.valor, 0], [-1.9, -3.6, 1.35]]);
    fotografar();
    for (let i = 0; i < foto.length; i++) { pontos.data[4 * i] = pontos.data[4 * i + 1] = pontos.data[4 * i + 2] = foto[i]; pontos.data[4 * i + 3] = 255; }
    pincel.putImageData(pontos, 0, 0); pano.needsUpdate = true;
    const saida = rodarRede(rede, foto), achadas = lerCaixas(saida, LIMIAR);
    caixas.forEach(({ l, r }, i) => { const c = achadas[i]; l.visible = r.visible = !!c; if (!c) return; moldura(l, c); r.texto(br(c.nota, 2)); r.position.set(...naTela(Math.max(0.06, c.x0 + 0.05), c.y0 > 0.12 ? c.y0 - 0.06 : 0.05)); });
    ln(br(Math.max(...notas(saida)), 2)); lp(`${achadas.length}`); la(video ? '—' : `${br(Math.min(100, 100 * alto), 0)}%`);
  }
  p.quadro((_, dt) => { if ((falta -= dt) <= 0) { olhar(); falta = video ? 0.2 : 1e9; } });
}
