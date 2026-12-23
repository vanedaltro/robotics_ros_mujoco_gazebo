import { br } from '../palco.js';
import { FLUXO } from './_dados-imitacao.js';

export const descricao = 'Um obstáculo entre a saída e a chegada. Rabiscos aleatórios se desentortam em dez passinhos e viram caminhos, uns por cima e outros por baixo. A linha vermelha é a resposta da rede treinada com erro quadrático, que passa pelo meio.';
export const dica = 'Arraste os passinhos de 0 a 10. A vermelha é a média de dois caminhos bons, e bate. Cada rabisco amarelo escolhe um lado e fica nele.';
export const opcoes = { plano: true, altura: 2.5, alvo: [0, 0, 0], proporcao: 1.75 };
export const estatica = true;

const PONTOS = 16, RAIO = 0.15, N = 14, E = 3.6, bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
export function carregar(nome) { const { camadas, dados } = FLUXO[nome], q = new Int8Array(bytes(dados).buffer); let k = 0; return camadas.map(([s, e, ew, eb]) => { const w = Float32Array.from(q.subarray(k, (k += s * e)), (v) => v * ew), b = Float32Array.from(q.subarray(k, (k += s)), (v) => v * eb); return { s, e, w, b }; }); }
export function passar(rede, x) { rede.forEach(({ s, e, w, b }, n) => { const y = new Float32Array(s); for (let i = 0; i < s; i++) { let v = b[i]; for (let j = 0; j < e; j++) v += w[i * e + j] * x[j]; y[i] = n < rede.length - 1 ? v / (1 + Math.exp(-v)) : v; } x = y; }); return x; }
/** Todos os estados do rabisco, do passo 0 ao 10. */
export function desenhar(rede, cena, ruido) { const r = [ruido]; for (let k = 0; k < 10; k++) { const v = passar(rede, [...cena, ...r[k], k / 10]); r.push(r[k].map((x, i) => x + v[i] / 10)); } return r; }
export default function (p) {
  const { COR, THREE } = p, fluxo = carregar('fluxo'), media = carregar('media'), X = (k) => (k / (PONTOS - 1) - 0.5) * E, Z = (y) => y * E;
  const bola = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(RAIO * E, 48), new THREE.MeshBasicMaterial({ color: COR.apagado, side: 2 }))); bola.rotation.x = Math.PI / 2; bola.position.y = 0.1;
  const linhas = Array.from({ length: N }, () => { const l = p.linha([], COR.amarelo, 2.5); l.material.transparent = true; l.material.opacity = 0.75; return l; }), m = p.linha([], COR.vermelho, 5);
  p.rotulo('saída', [-E / 2 - 0.02, 0, -0.18], COR.claro); const chegada = p.rotulo('chegada', [E / 2, 0, 0], COR.claro), rm = p.rotulo('média', [0, 0, 0], COR.vermelho);
  let sorte = 5, ruidos, cena; const acaso = () => { sorte = (sorte * 16807) % 2147483647; return sorte / 2147483647; }, sortear = () => { ruidos = Array.from({ length: N }, () => Array.from({ length: PONTOS }, () => Math.sqrt(-2 * Math.log(acaso())) * Math.cos(2 * Math.PI * acaso()))); };
  const passo = p.faixa('Passinhos', { min: 0, max: 10, passo: 1, valor: 10, aoMudar: mostrar }), ox = p.faixa('Obstáculo, na horizontal', { min: 0.35, max: 0.65, passo: 0.05, valor: 0.5, casas: 2, aoMudar: calcular }), oy = p.faixa('Obstáculo, na vertical', { min: -0.1, max: 0.1, passo: 0.05, valor: 0, casas: 2, aoMudar: calcular });
  p.botao('Outros rabiscos', () => { sortear(); calcular(); }, { destaque: true }); const lc = p.leitura('Por cima / por baixo'), lb = p.leitura('Bateram no obstáculo'); let estados, linhaMedia;
  const bate = (v) => { for (let k = 0; k < PONTOS - 1; k++) for (let f = 0; f < 1; f += 0.25) if (Math.hypot((k + f) / (PONTOS - 1) - cena[0], 0.2 * (v[k] + f * (v[k + 1] - v[k])) - cena[1]) < RAIO) return true; return false; };
  function calcular() { cena = [ox.valor, oy.valor, 0.05]; estados = ruidos.map((r) => desenhar(fluxo, cena, r)); linhaMedia = passar(media, cena); mostrar(); }
  function mostrar() {
    const k = passo.valor, alt = (v, i) => 0.2 * v[i], perto = Math.round(cena[0] * (PONTOS - 1)); bola.position.set((cena[0] - 0.5) * E, 0.1, Z(cena[1])); chegada.position.set(E / 2 - 0.05, 0, Z(cena[2]) - 0.18);
    const pontos = (v) => Array.from({ length: PONTOS }, (_, i) => [X(i), 0, Z(alt(v, i))]); linhas.forEach((l, i) => l.pontos(pontos(estados[i][k]))); m.pontos(pontos(linhaMedia).map(([x, , z]) => [x, -0.05, z])); rm.position.set(X(perto), -0.05, Z(alt(linhaMedia, perto)) - 0.16);
    if (k < 10) { lc('ainda é rabisco'); lb('—'); } else { const cima = estados.filter((e) => alt(e[10], perto) > cena[1]).length; lc(`${cima} / ${N - cima}`); lb(`${estados.filter((e) => bate(e[10])).length} de ${N} · a média ${bate(linhaMedia) ? 'bateu' : 'passou'}`); } p.desenhar();
  }
  sortear(); calcular();
}
