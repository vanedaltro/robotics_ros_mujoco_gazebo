import { br } from '../palco.js';
import { NOMES, abrir, carregar, contorno, fotos, passar, quadro, semRepetir } from './_yolo.js';

export const descricao = 'A câmera viaja junto com uma foto por dentro de um YOLO pequeno: a foto, os mapas de cada camada, a grade de 8 por 8 com a confiança de cada célula, as 64 caixas propostas e, no fim, as caixas que sobram.';
export const dica = 'Deixe andar ou arraste a etapa. Repare: os mapas ficam menores e mais estranhos, e no fim cada célula da grade fala por um pedaço da foto. Tudo é calculado agora, no seu aparelho.';
export const opcoes = { plano: true, altura: 3.5, alvo: [0, 0, 0], proporcao: 1.55 };

const L = 2.3, VAO = 3, NOMES_ETAPA = ['a foto', 'camada 1', 'camada 2', 'camada 3', 'camada 4', 'camada 5', 'camada 6', 'confiança por célula', 'as 64 caixas', 'resultado'];
export default function (p) {
  const { COR, THREE } = p, rede = carregar('v1'), cores = [COR.turquesa, COR.laranja], X = (k) => k * VAO, cinza = (v) => [v, v, v];
  const tomMapa = (v) => [0.06 + 0.35 * v * v + 0.55 * v ** 4, 0.09 + 0.78 * v, 0.11 + 0.7 * v];
  const foto = quadro(p, 64, L), tiras = [8, 16, 24, 24, 24, 24].map((m, k) => { const lado = [64, 32, 16, 8, 8, 8][k], c = Math.ceil(Math.sqrt(m)), q = quadro(p, c * (lado + 1) - 1, L); q.position.x = X(k + 1); return { q, c, lado, m }; });
  const fundos = [7, 8, 9].map((k) => { const q = quadro(p, 64, L); q.position.x = X(k); return q; }), calor = quadro(p, 8, L, { transparent: true, opacity: 0.62 }); calor.position.set(X(7), -0.01, 0);
  NOMES_ETAPA.forEach((nome, k) => {
    p.rotulo(nome, [X(k), 0, L / 2 + 0.2], COR.claro);
    p.rotulo(['64 × 64', '8 mapas de 64 × 64', '16 mapas de 32 × 32', '24 mapas de 16 × 16', '24 mapas de 8 × 8', '24 mapas de 8 × 8', '24 mapas de 8 × 8', '8 × 8 células', '7 números por célula', 'nota acima de 0,4'][k], [X(k), 0, -L / 2 - 0.2], COR.apagado);
    if (k) p.seta([X(k) - VAO + L / 2 + 0.1, 0, 0], [X(k) - L / 2 - 0.1, 0, 0], COR.laranja, 0.022);
  });
  const caixas = Array.from({ length: 64 }, () => p.linha([], COR.turquesa, 2)), finais = Array.from({ length: 5 }, () => ({ l: p.linha([], COR.turquesa, 4), r: p.rotulo('', [0, 0, 0]) }));
  caixas.forEach((l) => { l.material.transparent = true; });

  let qual = 0, x = 0, auto = true;
  const etapa = p.faixa('Etapa', { min: 0, max: 9, passo: 1, valor: 0, aoMudar: () => { auto = false; if (!p.tocando) x = X(etapa.valor); } });
  p.botao('Outra foto', () => { qual = (qual + 1) % fotos.length; calcular(); }, { destaque: true });
  const lo = p.leitura('Está em'), lm = p.leitura('Números aqui'), la = p.leitura('Achou');

  function calcular() {
    const f = fotos[qual].foto, camadas = passar(rede, f), r = abrir(camadas.at(-1).x), fica = semRepetir(r.filter((c) => c.nota > 0.4));
    foto.pintar((l, c) => cinza(f[64 * l + c])); fundos.forEach((q, i) => q.pintar((l, c) => cinza(f[64 * l + c] * [0.75, 0.6, 1][i])));
    tiras.forEach(({ q, c, lado, m }, k) => {
      const { x: v } = camadas[k], teto = Array.from({ length: m }, (_, a) => { let t = 1e-6; for (let i = 0; i < lado * lado; i++) t = Math.max(t, v[a * lado * lado + i]); return t; });
      q.pintar((l, col) => { const a = Math.floor(l / (lado + 1)) * c + Math.floor(col / (lado + 1)), li = l % (lado + 1), co = col % (lado + 1); return a >= m || li === lado || co === lado ? [0.06, 0.09, 0.11] : tomMapa(v[(a * lado + li) * lado + co] / teto[a]); });
    });
    calor.pintar((l, c) => { const v = Math.min(1, Math.max(0, r[8 * l + c].conf)); return [0.06 + 0.94 * v, 0.12 + 0.5 * v, 0.2 * (1 - v)]; });
    r.forEach((c, k) => { const forte = Math.min(1, Math.max(0, c.nota)); caixas[k].material.color.setHex(cores[c.classe]); caixas[k].material.opacity = 0.12 + 0.88 * forte; caixas[k].pontos(contorno(c.caixa, X(8), 0, L)); });
    finais.forEach(({ l, r: nome }, k) => { const c = fica[k]; l.visible = nome.visible = !!c; if (!c) return; const cor = cores[c.classe], q = contorno(c.caixa, X(9), 0, L, -0.05); l.material.color.setHex(cor); l.pontos(q); nome.texto(`${NOMES[c.classe]} ${br(c.nota, 2)}`); nome.element.style.color = `#${new THREE.Color(cor).getHexString()}`; nome.position.set(X(9) + ((c.caixa[0] - 32) * L) / 64, -0.05, q[0][2] + 0.11); });
    la(`${fica.length} objetos`);
  }
  const seguir = () => { p.camera.position.x = p.orbita.target.x = Math.max(0.0, x - 0.35 * Math.min(1, x)); const k = etapa.valor; lo(NOMES_ETAPA[k]); lm(br([4096, 32768, 16384, 6144, 1536, 1536, 1536, 448, 448, 448][k], 0)); };
  p.inicio(() => { auto = true; etapa.definir(0); x = 0; calcular(); seguir(); });
  p.quadro((t, dt) => {
    if (auto && dt > 0) { const k = Math.min(9, Math.floor(t / 2.2)); if (k !== etapa.valor) etapa.definir(k); }
    x += (X(etapa.valor) - x) * (1 - Math.exp(-4 * dt)); seguir();
  });
}
