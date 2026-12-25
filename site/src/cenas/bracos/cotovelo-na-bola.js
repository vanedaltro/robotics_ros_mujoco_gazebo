import { br, limitar } from '../palco.js';
import { anda, gira, vezes, IDENTIDADE } from './_cadeia.js';

export const descricao = 'Um braço de seis juntas vai de uma postura a outra em 2 segundos, com uma bola no caminho. O programa pode vigiar só a ponta ou o braço inteiro.';
export const dica = 'Vigiando só a ponta, o programa acha que está tudo livre e o braço atravessa a bola. Mude a bola de lugar: para que lado o caminho fica limpo mais depressa?';
export const opcoes = { camera: [1.5, -2.2, 1.55], alvo: [0.55, 0.02, 0.42], proporcao: 1.35 };

// Etapas 3 e 4 do capítulo: eixos z, y, y, x, y, x; cápsulas de 2,4 cm de raio; bola de 10 cm.
const CADEIA = [['z', 'z', 0.35], ['y', 'x', 0.45], ['y', 'x', 0.38], ['x', 'x', 0.12], ['y', 'x', 0.13], ['x', 'x', 0.12]], DE = [-0.35, -0.95, 1.36, 0.15, -0.55, 0.1], ATE = [0.6, -0.75, 1.05, 0.85, -0.65, -0.6];
export const DURACAO = 2, BOLA = [0.7, 0.14, 0.5], RB = 0.1, RC = 0.024;
const BASE = [0, 0, 0.05], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export function pontos(t) {
  const s = limitar(t / DURACAO, 0, 1), k = 10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5; let T = IDENTIDADE.map((l, i) => [l[0], l[1], l[2], i < 3 ? BASE[i] : 1]); const lista = [BASE];
  CADEIA.forEach(([eixo, para, l], i) => { T = vezes(vezes(T, gira(eixo, DE[i] + (ATE[i] - DE[i]) * k)), anda(para, l)); lista.push([T[0][3], T[1][3], T[2][3]]); });
  return lista;
}
/** Folga da ponta e menor folga do braço até a bola, em m. Negativa quer dizer que entrou. */
export function folgas(ps, bola) {
  const braco = ps.slice(1).map((b, i) => { const a = ps[i], d = b.map((v, k) => v - a[k]), u = limitar(d.reduce((s, v, k) => s + v * (bola[k] - a[k]), 0) / d.reduce((s, v) => s + v * v, 0), 0, 1); return dist(a.map((v, k) => v + u * d[k]), bola) - RB - RC; });
  return [dist(ps.at(-1), bola) - RB, Math.min(...braco)];
}
/** Primeiro instante em que o que o programa vigia encosta na bola; infinito se nunca. */
export function toque(bola, qual) { for (let t = 0; t <= DURACAO; t += 0.001) if (folgas(pontos(t), bola)[qual] <= 0) return t; return Infinity; }

export default function (p) {
  const { COR, THREE } = p; p.piso(4, 20); const base = p.malha(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 32), COR.apagado); base.rotation.x = Math.PI / 2; base.position.z = 0.03;
  const elos = CADEIA.map(([, , l], i) => { const m = p.malha(new THREE.CapsuleGeometry(RC, l, 8, 20), i % 2 ? COR.turquesa : COR.azul); return m; }), bola = p.bola(RB, COR.laranja), ponta = p.bola(0.03, COR.amarelo), rastro = p.linha([], COR.amarelo, 2), nome = p.rotulo('ponta', [0, 0, 0], COR.amarelo), CIMA = new THREE.Vector3(0, 1, 0);
  const vigia = p.escolha('O programa vigia', [[0, 'só a ponta'], [1, 'o braço inteiro']], { aoMudar: () => p.recomecar() }), lado = p.faixa('Bola para o lado', { min: -30, max: 50, passo: 5, valor: 0, unidade: 'cm', aoMudar: () => p.recomecar() }), alto = p.faixa('Bola para cima', { min: -25, max: 30, passo: 5, valor: 0, unidade: 'cm', aoMudar: () => p.recomecar() }), lp = p.leitura('Ponta até a bola'), lb = p.leitura('Braço até a bola'), lt = p.leitura('O programa diz'); let t, para, centro;
  p.inicio(() => { t = 0; centro = [BOLA[0], BOLA[1] + lado.valor / 100, BOLA[2] + alto.valor / 100]; bola.position.set(...centro); para = toque(centro, Number(vigia.valor)); lt(para < 9 ? `bate em ${br(para, 2)} s` : 'caminho livre'); });
  p.quadro((_, dt) => {
    t += 0.6 * dt; if (t > DURACAO + 0.9) t = 0; const ps = pontos(Math.min(t, para, DURACAO)), [fp, fb] = folgas(ps, centro);
    elos.forEach((m, i) => { const a = new THREE.Vector3(...ps[i]), b = new THREE.Vector3(...ps[i + 1]); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(CIMA, b.sub(a).normalize()); });
    ponta.position.set(...ps.at(-1)); nome.position.set(ps.at(-1)[0], ps.at(-1)[1], ps.at(-1)[2] + 0.08); bola.material.color.set(fb <= 0.0005 ? COR.vermelho : COR.laranja); rastro.pontos(Array.from({ length: 41 }, (_, i) => pontos((Math.min(t, para, DURACAO) * i) / 40).at(-1)));
    lp(`${br(100 * fp, 0)} cm`); lb(fb <= 0.0005 ? 'encostou' : `${br(100 * fb, 0)} cm`);
  });
}
