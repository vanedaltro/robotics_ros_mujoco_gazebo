import { br, rk4 } from '../palco.js';
import { ralear, repetir } from './_comum.js';

export const descricao = 'À esquerda, um pêndulo controlado. À direita, uma tigela que representa a função de Lyapunov: a bolinha é o estado do pêndulo e desce até o fundo.';
export const dica = 'Laranja marca os trechos em que V subiu. Erre a gravidade: o pêndulo ainda chega, mas a bolinha sobe um pedaço da tigela e a prova deixa de valer.';
export const opcoes = { proporcao: 1.4, camera: [0.5, -5.7, 4.2], alvo: [0.5, 0, 1.05] };

const T = 5, N = 500, ALTO = 0.42;
export const V = (q, v) => 2 * q * q + (v * v) / 2;

/** Pêndulo com τ = ĝ·sen q − 4q − 3v. O modelo certo tem ĝ = 9,81. */
export function simular(q0, v0, g) {
  const f = ([q, v]) => [v, (g - 9.81) * Math.sin(q) - 4 * q - 3 * v], lista = [[q0, v0]];
  for (let i = 0; i < N; i++) lista.push(rk4(f, lista[i], T / N));
  return lista;
}
export const subidas = (lista) => lista.filter((x, i) => i && V(...x) - V(...lista[i - 1]) > 1e-8).length;

export default function (p) {
  const { COR, THREE } = p;
  // A tigela: anéis de V constante, com q na horizontal e v (pela metade) na profundidade.
  const CX = 1.35, na = (q, v, folga = 0) => [CX + q, v / 2, ALTO * V(q, v) + folga];
  const anel = (c, n = 64) => Array.from({ length: n + 1 }, (_, i) => { const a = (2 * Math.PI * i) / n; return [Math.sqrt(c / 2) * Math.cos(a), Math.sqrt(2 * c) * Math.sin(a)]; });
  const TOPO = 5.2, perfil = Array.from({ length: 41 }, (_, i) => { const r = (Math.sqrt(TOPO / 2) * i) / 40; return new THREE.Vector2(r, ALTO * 2 * r * r); });
  const tigela = p.adicionar(new THREE.Mesh(new THREE.LatheGeometry(perfil, 72), p.material(0x2a5560, { side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false })));
  tigela.rotation.x = Math.PI / 2; tigela.position.x = CX;
  for (const c of [0.4, 1.4, 3, TOPO]) p.linha(anel(c).map(([q, v]) => na(q, v)), COR.risco, 1.5);
  p.rotulo('ângulo q', na(0.8, -3.2, -0.25)); p.rotulo('velocidade v', na(0, 3.2, 0.25));
  const bola = p.bola(0.09, COR.claro), descendo = p.linha([], COR.turquesa, 4), subindo = [0, 1, 2].map(() => p.linha([], COR.laranja, 6));

  const base = [-1.5, 0, 0.35], pendulo = p.adicionar(new THREE.Group()), haste = p.caixote(0.05, 0.05, 1, COR.claro), massa = p.bola(0.13, COR.turquesa);
  haste.position.z = 0.5; massa.position.z = 1; pendulo.add(haste, massa); pendulo.position.set(...base);
  // q = 0 é o pêndulo pendurado: a gravidade −9,81·sen q puxa para lá.
  pendulo.position.z = 1.6; p.bola(0.08, COR.claro).position.set(-1.5, 0, 1.6);
  p.linha([[-1.5, 0.1, 1.6], [-1.5, 0.1, 0.35]], COR.apagado, 1.5, { tracejada: true }); p.rotulo('alvo', [-1.5, 0, 0.15]);

  const refazer = { aoMudar: () => p.recomecar() };
  const q0 = p.faixa('Ângulo inicial', { min: -1.4, max: 1.4, passo: 0.1, valor: 1.4, unidade: 'rad', ...refazer });
  const v0 = p.faixa('Velocidade inicial', { min: -1.5, max: 1.5, passo: 0.1, valor: 0, unidade: 'rad/s', ...refazer });
  let g = 9.81, dados;
  p.botao('Errar a gravidade: 7,5', (b) => { g = g === 9.81 ? 7.5 : 9.81; b.textContent = g === 9.81 ? 'Errar a gravidade: 7,5' : 'Acertar a gravidade: 9,81'; p.recomecar(); }, { destaque: true });
  const energia = p.leitura('V agora'), taxa = p.leitura('V por segundo'), sobe = p.leitura('V subiu em');
  p.inicio(() => {
    dados = simular(q0.valor, v0.valor, g);
    // Cada trecho em que V sobe vira uma linha laranja.
    const trechos = [];
    let subia = false;
    dados.slice(1).forEach((x, i) => {
      const sobe = V(...x) - V(...dados[i]) > 1e-8;
      if (sobe && !subia) trechos.push([na(...dados[i], 0.02)]);
      if (sobe) trechos.at(-1).push(na(...x, 0.02));
      subia = sobe;
    });
    subindo.forEach((linha, i) => linha.pontos(trechos[i] ?? []));
    sobe(`${subidas(dados)} de ${N} passos`);
  });
  repetir(p, T, (t) => {
    const i = Math.round((t * N) / T), [q, v] = dados[i];
    pendulo.rotation.y = Math.PI - q;
    bola.position.set(...na(q, v, 0.08));
    descendo.pontos(ralear(dados.slice(0, i + 1), 4).map(([a, b]) => na(a, b, 0.012)));
    energia(br(V(q, v), 3)); taxa(br(4 * q * v + v * ((g - 9.81) * Math.sin(q) - 4 * q - 3 * v), 2));
  });
}
