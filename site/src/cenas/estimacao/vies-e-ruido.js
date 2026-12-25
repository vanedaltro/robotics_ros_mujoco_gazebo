import { br } from '../palco.js';
import { rms, sorteador } from './_comum.js';

export const descricao = 'Um sensor de distância mede uma parede a 1 metro. Uma faixa mostra 300 leituras soltas, e a outra mostra 300 médias de várias leituras, com o centro de cada nuvem marcado.';
export const dica = 'Aumente quantas leituras entram na média: a nuvem de baixo aperta e continua no lugar errado. Depois calibre: ela anda para o lugar certo sem apertar.';
export const opcoes = { plano: true, altura: 2.9, alvo: [0, 0, 0.05], proporcao: 1.35 };
export const estatica = true;

const QUANTAS = 300;
/** 300 médias de n leituras. O viés de calibração sai de outras 300 leituras. */
export function medir({ vies, ruido, n, calibrado }, semente = 65) {
  const s = sorteador(semente), le = () => 1 + vies + s.normal(0, ruido); let soma = 0; for (let i = 0; i < 300; i++) soma += le() - 1;
  const b = calibrado ? soma / 300 : 0, media = (k) => { let m = 0; for (let i = 0; i < k; i++) m += le(); return m / k - b; };
  return { b: soma / 300, soltas: Array.from({ length: QUANTAS }, () => media(1)), medias: Array.from({ length: QUANTAS }, () => media(n)) };
}
export const resumo = (l) => { const m = l.reduce((s, v) => s + v, 0) / l.length; return { centro: m - 1, desvio: rms(l.map((v) => v - m)), rmse: rms(l.map((v) => v - 1)) }; };

export default function (p) {
  const { COR, THREE } = p, X = (m) => (m - 1) * 3, faixas = [0.22, -1.02], cores = [COR.laranja, COR.turquesa], s = sorteador(3), altos = Array.from({ length: QUANTAS }, () => s.uniforme(0.06, 0.62));
  const nuvens = faixas.map((_, i) => { const m = p.adicionar(new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: cores[i] }), QUANTAS)); m.frustumCulled = false; return m; });
  const centros = cores.map((c) => p.linha([], COR.claro, 4)), nomes = faixas.map((z, i) => { const r = p.rotulo('', [-1.6, 0, z + 0.78], cores[i]); r.center.set(0, 0.5); return r; });
  faixas.forEach((z) => { p.linha([[-1.6, 0.1, z], [1.6, 0.1, z]], COR.apagado, 1.5); for (const m of [0.6, 0.8, 1, 1.2, 1.4]) { p.linha([[X(m), 0.1, z], [X(m), 0.1, z - 0.05]], COR.apagado, 1.5); p.rotulo(br(m, 1), [X(m), 0, z - 0.13]); } });
  p.linha([[0, 0.05, -1.02], [0, 0.05, 1.22]], COR.amarelo, 2, { tracejada: true }); p.rotulo('parede: 1 m', [0, 0, 1.33], COR.amarelo);
  let calibrado = false; const muda = { aoMudar: atualizar }, vies = p.faixa('Viés', { min: -20, max: 20, passo: 1, valor: 15, unidade: 'cm', ...muda }), ruido = p.faixa('Ruído (desvio)', { min: 1, max: 16, passo: 1, valor: 8, unidade: 'cm', ...muda }), n = p.faixa('Leituras em cada média', { min: 1, max: 100, passo: 1, valor: 16, ...muda });
  p.botao('Calibrar', (b) => { calibrado = !calibrado; b.textContent = calibrado ? 'Tirar a calibração' : 'Calibrar'; atualizar(); }, { destaque: true }); const lb = p.leitura('Viés estimado'), ld = p.leitura('Desvio (solta, média)'), lr = p.leitura('RMSE (solta, média)');
  const m4 = new THREE.Matrix4();
  function atualizar() {
    const d = medir({ vies: vies.valor / 100, ruido: ruido.valor / 100, n: n.valor, calibrado }), listas = [d.soltas, d.medias], r = listas.map(resumo);
    listas.forEach((l, i) => { l.forEach((v, k) => { nuvens[i].setMatrixAt(k, m4.makeTranslation(Math.max(-1.62, Math.min(1.62, X(v))), 0, faixas[i] + altos[k])); }); nuvens[i].instanceMatrix.needsUpdate = true; const x = X(1 + r[i].centro); centros[i].pontos([[x, -0.1, faixas[i]], [x, -0.1, faixas[i] + 0.7]]); });
    nomes[0].texto('leituras soltas'); nomes[1].texto(n.valor > 1 ? `médias de ${n.valor}` : 'média de 1: a própria'); const cm = (v) => br(100 * v, 1); lb(`${cm(d.b)} cm`); ld(`${cm(r[0].desvio)} e ${cm(r[1].desvio)} cm`); lr(`${cm(r[0].rmse)} e ${cm(r[1].rmse)} cm`); p.desenhar();
  }
  atualizar();
}
