import { br } from '../palco.js';
import { repetir } from './_comum.js';

export const descricao = 'Um drone sobe 1 metro. A cada instante uma linha laranja mostra o futuro que ele planejou, que é jogado fora e refeito no passo seguinte.';
export const dica = 'Cada bolinha laranja é um passo de 50 ms do plano. Encurte o horizonte: ele não enxerga a frenagem a tempo e passa da meta. A cena roda na metade da velocidade.';
export const opcoes = { proporcao: 1.5, camera: [1.2, -4.0, 1.15], alvo: [1.2, 0, 0.9] };

const H = 0.05, RHO = 0.01, T = 4;

/** Quanto o comando j sobe a altura no fim do passo i, como no capítulo. */
const matriz = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j <= i ? (i - j + 0.5) * H * H : 0)));

/** min ½uᵀ(GᵀG + ρI)u − uᵀGᵀr com |u| ≤ limite: acerta um comando por vez até ninguém querer mudar. */
export function criarPlanejador(n) {
  const G = matriz(n), hess = G.map((_, a) => G.map((_, b) => G.reduce((s, l) => s + l[a] * l[b], 0) + (a === b ? RHO : 0)));
  return (z, v, limite, u = Array(n).fill(0)) => {
    const falta = G.map((_, i) => 1 - z - v * H * (i + 1)), alvo = G.map((_, a) => G.reduce((s, l, i) => s + l[a] * falta[i], 0));
    u = [...u];
    for (let volta = 0, mudou = 1; volta < 3000 && mudou > 1e-6; volta++) {
      mudou = 0;
      for (let a = 0; a < n; a++) {
        let r = alvo[a] + hess[a][a] * u[a];
        for (let b = 0; b < n; b++) r -= hess[a][b] * u[b];
        const novo = Math.max(-limite, Math.min(limite, r / hess[a][a]));
        mudou = Math.max(mudou, Math.abs(novo - u[a])); u[a] = novo;
      }
    }
    return { u, alturas: G.map((linha, i) => z + v * H * (i + 1) + linha.reduce((s, g, j) => s + g * u[j], 0)) };
  };
}

/** Malha fechada: mede, planeja n comandos, aplica só o primeiro. */
export function voar(n, limite) {
  const planejar = criarPlanejador(n), lista = [];
  let z = 0, v = 0, plano;
  for (let k = 0; k <= T / H; k++) {
    plano = planejar(z, v, limite, plano && [...plano.u.slice(1), 0]);
    lista.push({ z, u: plano.u[0], alturas: plano.alturas });
    z += H * v + (H * H * plano.u[0]) / 2; v += H * plano.u[0];
  }
  return lista;
}

export default function (p) {
  const { COR, THREE } = p;
  p.piso(8, 32);
  const x = (t) => 0.45 * t + 0.25; // o tempo corre para a direita
  p.linha([[-0.3, 0, 1], [x(5.2), 0, 1]], COR.amarelo, 2, { tracejada: true }); p.rotulo('meta: 1 m', [x(4.7), 0, 1.13], COR.amarelo);
  p.linha([[x(0), 0, 0.005], [x(5.2), 0, 0.005]], COR.apagado, 1.5); p.rotulo('tempo', [x(4.9), 0, -0.1]);
  const drone = p.adicionar(new THREE.Group());
  drone.add(p.caixote(0.12, 0.12, 0.04, COR.turquesa));
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const braco = p.caixote(0.19, 0.018, 0.018, COR.claro), helice = p.malha(new THREE.CylinderGeometry(0.075, 0.075, 0.006, 32), COR.claro, { transparent: true, opacity: 0.45 });
    braco.position.set(a * 0.07, b * 0.07, 0); braco.rotation.z = Math.atan2(b, a);
    helice.position.set(a * 0.135, b * 0.135, 0.03); helice.rotation.x = Math.PI / 2;
    drone.add(braco, helice);
  }
  const feito = p.linha([], COR.turquesa, 4), plano = p.linha([], COR.laranja, 3), bolinhas = Array.from({ length: 40 }, () => p.bola(0.014, COR.laranja));

  const refazer = { aoMudar: () => p.recomecar() };
  const n = p.faixa('Horizonte N', { min: 2, max: 40, passo: 1, valor: 12, unidade: 'passos', ...refazer });
  const limite = p.faixa('Limite do motor', { min: 0.5, max: 10, passo: 0.5, valor: 2, unidade: 'm/s²', ...refazer });
  const comando = p.leitura('Comando aplicado'), prevista = p.leitura('Altura no fim do plano'), pico = p.leitura('Altura máxima');
  let voo;
  p.inicio(() => { voo = voar(n.valor, limite.valor); pico(`${br(Math.max(...voo.map((d) => d.z)), 2)} m`); });
  repetir(p, T, (t) => {
    const k = Math.floor(t / H + 1e-9), { z, u, alturas } = voo[k];
    drone.position.set(x(k * H), 0, z);
    feito.pontos(voo.slice(0, k + 1).map((d, i) => [x(i * H), 0, d.z]));
    const futuro = alturas.map((alt, i) => [x((k + i + 1) * H), 0, alt]);
    plano.pontos([[x(k * H), 0, z], ...futuro]);
    bolinhas.forEach((b, i) => { b.visible = i < futuro.length; if (b.visible) b.position.set(...futuro[i]); });
    comando(`${br(u, 2)} m/s²`); prevista(`${br(alturas.at(-1), 2)} m`);
  }, { ritmo: 0.5 });
}
