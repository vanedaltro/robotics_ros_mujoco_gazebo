import { br, rk4 } from '../palco.js';
import { repetir } from './_comum.js';

export const descricao = 'Um carrinho corre para debaixo de uma haste com uma bolinha na ponta. O leitor escolhe a inclinação inicial e a pressa dos polos.';
export const dica = 'A física é a completa, com seno e tudo; o ganho veio da versão reta. A seta é a força: ela fica vermelha quando passa dos 29,43 N que o chão aguenta.';
export const opcoes = { proporcao: 1.4, camera: [0.4, -3.1, 1.0], alvo: [0, 0, 0.3] };

const M = 3, m = 2, l = 0.5, g = 9.81, H = 0.001, T = 5;
export const ATRITO = 0.6 * (M + m) * g;

/** Ganhos [k1, k2, k3, k4] que põem os polos onde se quer, comparando os polinômios termo a termo. */
export function ganhos(polos) {
  const [, p3, p2, p1, p0] = polos.reduce((c, r) => [...c, 0].map((v, i) => v - r * (c[i - 1] ?? 0)), [1]);
  const b1 = 1 / M, b2 = -1 / (M * l), d = ((M + m) * g) / (M * l), e = g / (M * l);
  const k1 = -p0 / e, k3 = -p1 / e;
  return [k1, (p2 + d - b1 * k1) / b2, k3, (p3 - b1 * k3) / b2];
}

/** Estados [s, θ, ṡ, θ̇, F] a cada 10 ms, com o modelo completo. Para se a haste passa da horizontal. */
export function soltar(K, graus, teto = Infinity) {
  let x = [0, (graus * Math.PI) / 180, 0, 0], pico = 0, longe = 0;
  const lista = [];
  for (let i = 0; i <= T / H; i++) {
    const F = Math.max(-teto, Math.min(teto, -K.reduce((s, k, j) => s + k * x[j], 0)));
    pico = Math.max(pico, Math.abs(F)); longe = Math.max(longe, Math.abs(x[0]));
    if (i % 10 === 0) lista.push([...x, F]);
    if (Math.abs(x[1]) > Math.PI / 2) return { lista, pico, longe, caiu: true };
    x = rk4(([, th, v, w]) => {
      const S = Math.sin(th), C = Math.cos(th), a = (F + m * S * (l * w * w - g * C)) / (M + m * S * S);
      return [v, w, a, (g * S - a * C) / l];
    }, x, H);
  }
  return { lista, pico, longe, caiu: false };
}

export default function (p) {
  const { COR, THREE } = p;
  p.piso(12, 48);
  p.caixote(9, 0.06, 0.03, COR.apagado).position.z = 0.02;
  const carro = p.adicionar(new THREE.Group()), base = p.caixote(0.34, 0.24, 0.12, COR.turquesa);
  base.position.z = 0.12;
  const rodas = [-0.11, 0.11].flatMap((x) => [-0.13, 0.13].map((y) => { const r = p.roda(0.05, 0.03, COR.claro); r.position.set(x, y, 0.05); return r; }));
  const haste = new THREE.Group(), barra = p.caixote(0.025, 0.025, l, COR.claro), bolinha = p.bola(0.06, COR.laranja);
  barra.position.z = l / 2; bolinha.position.z = l; haste.position.z = 0.18; haste.add(barra, bolinha);
  const seta = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.018);
  carro.add(base, ...rodas, haste, seta);
  const nome = p.rotulo('força');

  const refazer = { aoMudar: () => p.recomecar() };
  const graus = p.faixa('Soltar de', { min: 1, max: 60, passo: 1, valor: 15, unidade: '°', ...refazer });
  const pressa = p.faixa('Pressa dos polos', { min: 1, max: 2, passo: 0.1, valor: 1, unidade: '×', ...refazer });
  let limitar = false, dados;
  p.botao('Pôr o limite do chão', (b) => { limitar = !limitar; b.textContent = limitar ? 'Tirar o limite do chão' : 'Pôr o limite do chão'; p.recomecar(); }, { destaque: true });
  const maior = p.leitura('Maior força'), anda = p.leitura('A base anda até'), fim = p.leitura('Resultado');
  p.inicio(() => {
    dados = soltar(ganhos([-1.5, -2, -5, -6].map((v) => v * pressa.valor)), graus.valor, limitar ? ATRITO : Infinity);
    maior(`${br(dados.pico, 1)} N`); anda(dados.caiu ? '—' : `${br(dados.longe, 2)} m`); fim(dados.caiu ? 'caiu' : 'ficou em pé');
  });
  repetir(p, T, (t) => {
    const [s, th, , , F] = dados.lista[Math.min(Math.round(t / 0.01), dados.lista.length - 1)];
    // A câmera só acompanha quando o carrinho vai longe.
    const passo = s - Math.max(-0.7, Math.min(0.7, s)) - p.orbita.target.x;
    p.camera.position.x += passo; p.orbita.target.x += passo;
    carro.position.x = s; haste.rotation.y = th;
    rodas.forEach((r) => { r.rotation.y = s / 0.05; });
    const parado = dados.caiu && t >= (dados.lista.length - 1) * 0.01, tamanho = parado ? 0 : Math.max(-0.9, Math.min(0.9, F / 60)), lado = Math.sign(tamanho) || 1;
    seta.mover([lado * 0.18, -0.16, 0.12], [lado * 0.18 + tamanho, -0.16, 0.12]);
    seta.children.forEach((parte) => parte.material.color.set(Math.abs(F) >= ATRITO - 1e-9 ? COR.vermelho : COR.laranja));
    nome.visible = Math.abs(tamanho) > 0.05;
    nome.texto(`${br(Math.abs(F), 0)} N`); nome.position.set(s + lado * 0.3 + tamanho / 2, -0.16, 0.3);
    barra.material.color.set(parado ? COR.vermelho : COR.claro);
  });
}
