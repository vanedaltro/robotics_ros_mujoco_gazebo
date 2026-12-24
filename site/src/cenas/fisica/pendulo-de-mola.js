import { br, limitar, rk4 } from '../palco.js';
import { mola, rad } from './_comum.js';

export const descricao = 'Uma bola presa a uma mola balança e quica ao mesmo tempo, deixando um rastro. Uma barra ao lado mostra a energia total, que deve ficar parada.';
export const dica = 'Tire os termos de giro e olhe a barra: ela muda sozinha, e energia não aparece do nada. É assim que se descobre termo esquecido em uma equação.';
export const opcoes = { camera: [0.45, -5.4, -0.5], alvo: [0.45, 0, -0.98], proporcao: 1.4 };

const G = 9.81, M = 1, R0 = 1;
/** Equações do capítulo em r e θ. Sem os termos de giro, somem r θ'² e 2 r' θ'. */
export const derivada = (k, giro) => ([r, a, dr, da]) => [dr, da, (giro ? r * da * da : 0) + G * Math.cos(a) - (k / M) * (r - R0), -(G * Math.sin(a) + (giro ? 2 * dr * da : 0)) / r];
export const energia = (k, [r, a, dr, da]) => (M * (dr * dr + (r * da) ** 2)) / 2 - M * G * r * Math.cos(a) + (k * (r - R0) ** 2) / 2;

export default function (p) {
  const { COR, THREE } = p, eixo = p.roda(0.04, 0.2, COR.claro), corpo = mola(p, COR.claro, 0.07, 14), bola = p.bola(0.1, COR.turquesa), rastro = p.linha([], COR.turquesa, 2);
  const X = 2.05, ZERO = -1.3, barra = p.caixote(0.26, 0.26, 1, COR.turquesa), marca = p.linha([], COR.claro, 2.5); barra.position.x = X; p.rotulo('energia', [X, 0, ZERO - 0.95]);
  const k = p.faixa('Mola', { min: 20, max: 200, passo: 10, valor: 40, unidade: 'N/m', aoMudar: () => p.recomecar() }), solta = p.faixa('Solta de', { min: 5, max: 70, passo: 5, valor: 50, unidade: '°', aoMudar: () => p.recomecar() });
  let giro = true, x, E0, t, trilha, n, quebrou;
  const chave = p.botao('Tirar os termos de giro', () => { giro = !giro; chave.textContent = giro ? 'Tirar os termos de giro' : 'Devolver os termos'; p.recomecar(); }, { destaque: true });
  const le = p.leitura('Energia'), l0 = p.leitura('Energia no começo'), lt = p.leitura('Tempo');
  p.inicio(() => { x = [1.2, rad(solta.valor), 0, 0]; E0 = energia(k.valor, x); t = n = 0; trilha = []; quebrou = 0; });
  p.fisica(0.002, (h) => {
    if (quebrou) { quebrou += h; if (quebrou > 2) p.recomecar(); return; }
    x = rk4(derivada(k.valor, giro), x, h); t += h;
    if (x[0] < 0.15 || x[0] > 3 || Math.abs(energia(k.valor, x) - E0) > 25) quebrou = h;
    if (n++ % 12 === 0) { trilha.push([x[0] * Math.sin(x[1]), 0.05, -x[0] * Math.cos(x[1])]); if (trilha.length > 260) trilha.shift(); }
    if (t > 30) p.recomecar();
  });
  const cima = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3();
  p.quadro(() => {
    const [r, a] = x, P = [r * Math.sin(a), 0, -r * Math.cos(a)], E = energia(k.valor, x), escala = (e) => limitar(0.8 + (e - E0) * 0.045, 0.03, 1.9), ruim = Math.abs(E - E0) > 0.3;
    bola.position.set(...P); corpo.scale.set(1, 1, r); corpo.quaternion.setFromUnitVectors(cima, dir.set(...P).normalize()); rastro.pontos(trilha);
    barra.scale.z = escala(E); barra.position.z = ZERO - 0.75 + escala(E) / 2; barra.material.color.setHex(ruim ? COR.vermelho : COR.turquesa); const zm = ZERO - 0.75 + 0.8; marca.pontos([[X - 0.25, -0.15, zm], [X + 0.25, -0.15, zm]]);
    le(`${br(E, 2)} J`); l0(`${br(E0, 2)} J`); lt(`${br(t, 1)} s`);
  });
}
