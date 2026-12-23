import { br } from '../palco.js';
import { sorteador, superficie } from '../estimacao/_comum.js';
import { CASAS, LADO, achar, carregar, confianca, fotografar, passar } from './_detector.js';

export const descricao = 'Uma rede neural de verdade procura copos e caixas em uma foto que muda o tempo todo. Acima da foto flutua o mapa de confiança: os morros marcam onde a rede acha que há um objeto. Argolas mostram os objetos encontrados.';
export const dica = 'Abaixe a luz devagar: a rede que só viu luz fixa fica cega de repente. Troque pela rede treinada com luz variada e compare. A caneta existe para confundir.';
export const opcoes = { camera: [0, -4.7, 3.5], alvo: [0, 0, 0.25] };

const E = 3.4 / LADO, X = (u) => (u - 32) * E, Y = (v) => (32 - v) * E, NOMES = ['copo', 'caixa'], ALTO = 1.05;

export default function (p) {
  const { COR, THREE } = p, cores = [COR.turquesa, COR.laranja], redes = { fixa: carregar('fixa'), variada: carregar('variada') };
  const pixels = new Uint8Array(4 * LADO * LADO).fill(255), textura = new THREE.DataTexture(pixels, LADO, LADO); textura.colorSpace = THREE.SRGBColorSpace; textura.magFilter = THREE.NearestFilter; p.limpezas.push(() => textura.dispose());
  p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: textura })));
  const mapa = superficie(p, { nx: CASAS, ny: CASAS, x: [X(2), X(62)], y: [Y(62), Y(2)], extra: { transparent: true, opacity: 0.45, depthWrite: false } }); p.rotulo('mapa de confiança', [0, 1.75, ALTO], COR.apagado);
  const marcas = Array.from({ length: 8 }, () => { const a = p.malha(new THREE.TorusGeometry(0.46, 0.022, 8, 40), COR.claro), r = p.rotulo('', [0, 0, 0], COR.claro); return { a, r }; });

  let rede = 'fixa', s, foto = new Float32Array(LADO * LADO), espera;
  const luz = p.faixa('Luz', { min: 0.2, max: 1.2, passo: 0.05, valor: 1, aoMudar: olhar }), sombra = p.faixa('Sombra de um lado', { min: 0, max: 0.6, passo: 0.05, valor: 0, aoMudar: olhar });
  const limiar = p.faixa('Limiar', { min: 0.1, max: 0.9, passo: 0.05, valor: 0.5, aoMudar: olhar });
  const troca = p.botao('Rede: treinada com luz fixa', () => { rede = rede === 'fixa' ? 'variada' : 'fixa'; troca.textContent = `Rede: treinada com luz ${rede}`; olhar(); }, { destaque: true });
  const la = p.leitura('Achou'), lf = p.leitura('Alarmes falsos'), le = p.leitura('Erro médio');

  const bancada = (t) => [
    { tipo: 'caneta', u: 34 + 6 * Math.sin(0.23 * t), v: 50, giro: 0.35 + 0.2 * Math.sin(0.4 * t), tom: 0.8 },
    { tipo: 'copo', u: 17 + 5 * Math.sin(0.5 * t), v: 20 + 6 * Math.cos(0.37 * t), tamanho: 6.6, tom: 0.85 },
    { tipo: 'caixa', u: 46 + 5 * Math.cos(0.31 * t), v: 19 + 5 * Math.sin(0.45 * t), tamanho: 6.4, giro: 0.4 * t, tom: 0.75 },
    { tipo: 'copo', u: 48 + 5 * Math.sin(0.41 * t + 1), v: 43 + 4 * Math.sin(0.29 * t), tamanho: 5.6, tom: 0.7 },
  ];
  function olhar() {
    const objetos = bancada(p.tempo); fotografar(foto, objetos, { luz: luz.valor, sombra: sombra.valor, direcao: 0.6 }, s);
    for (let l = 0; l < LADO; l++) for (let c = 0; c < LADO; c++) { const k = 4 * ((LADO - 1 - l) * LADO + c); pixels[k] = pixels[k + 1] = pixels[k + 2] = 255 * foto[l * LADO + c]; } textura.needsUpdate = true;
    const saida = passar(redes[rede], foto), achados = achar(saida, limiar.valor), faltam = objetos.slice(1); let erro = 0, certos = 0;
    mapa.atualizar((i, j) => { const l = CASAS - 1 - j, a = confianca(saida, 0, l, i), b = confianca(saida, 1, l, i); return [0.12 + ALTO * Math.max(a, b), a > b ? 0.5 * a : 0.5 * a + b]; });
    for (const e of achados) { const k = faltam.findIndex((o) => o.tipo === NOMES[e.classe] && Math.hypot(o.u - e.u, o.v - e.v) < 3); e.certo = k >= 0; if (e.certo) { const [o] = faltam.splice(k, 1); erro += Math.hypot(o.u - e.u, o.v - e.v); certos++; } }
    marcas.forEach(({ a, r }, i) => {
      const e = achados[i]; a.visible = r.visible = !!e; if (!e) return;
      const cor = e.certo ? cores[e.classe] : COR.vermelho; a.position.set(X(e.u), Y(e.v), 0.03); a.material.color.setHex(cor);
      r.position.set(X(e.u), Y(e.v) - 0.62, 0.03); r.texto(`${NOMES[e.classe]} ${br(e.c, 2)}`);
    });
    la(`${certos} de 3`); lf(br(achados.length - certos, 0)); le(certos ? `${br(erro / certos, 2)} px` : '—');
  }
  p.inicio(() => { s = sorteador(8); espera = 0; olhar(); });
  p.quadro((_, dt) => { if (dt > 0 && (espera -= dt) <= 0) { espera = 0.08; olhar(); } }); // umas 12 fotos por segundo
}
