import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';

export const descricao = 'Um pé de 12 centímetros sobe um degrau que o sensor mediu com erro. A faixa verde é onde a regra deixa pisar. A cada passo o erro do sensor é sorteado e a quina de verdade aparece em outro lugar.';
export const dica = 'Com desconto zero, pisar perto da quina é cara ou coroa. Aumente o erro do sensor até o robô recusar o degrau. E atrase a subida do pé: ele tropeça.';
export const opcoes = { plano: true, altura: 6.4, alvo: [0.9, 0, 1.9], proporcao: 1.35 };

const MEIO = 6, L = 30, ESPELHO = 17, SOBRA = 5, SEMENTE = 4, suave = (u) => u * u * u * (10 - 15 * u + 6 * u * u);
/** Folga até a borda mais próxima, em cm, como no capítulo. */
export const folga = (x, sigma, k) => Math.min(x, L - x) - MEIO - k * sigma;
export const alvoDe = (modo, sigma, k) => { const x = modo === 'centro' ? L / 2 : MEIO + k * sigma; return folga(x, sigma, k) >= (modo === 'centro' ? 1e-9 : -1e-9) ? x : null; };
/** Centro do pé (x, z) na fração u do passo. A subida termina em `sobe`. */
export const caminho = (u, alvo, sobe) => [-15 + (alvo + 15) * suave(u), (ESPELHO + SOBRA) * suave(Math.min(1, u / sobe))];
export function folgaNaQuina(alvo, sobe, quina = 0) { let pior = Infinity; for (let i = 0; i <= 400; i++) { const [x, z] = caminho(i / 400, alvo, sobe); if (x + MEIO > quina) pior = Math.min(pior, z - ESPELHO); } return pior; }
export function chance(alvo, sigma, n = 40000) { const s = sorteador(3); let fora = 0; for (let i = 0; i < n; i++) if (alvo - MEIO < s.normal(0, sigma)) fora++; return fora / n; }

export default function (p) {
  const { COR } = p, E = 0.1, m = (x, z) => [x * E, 0, z * E], VERDE = 0x5fd38a;
  const real = p.linha([], COR.claro, 5), visto = p.linha([], COR.apagado, 2, { tracejada: true }), faixa = p.linha([], VERDE, 9), curva = p.linha([], COR.risco, 2, { tracejada: true });
  const pe = p.caixote(2 * MEIO * E, 0.3, 0.16, COR.turquesa), canela = p.linha([], COR.turquesa, 6), fala = p.rotulo('', [0, 0, 0]), nVe = p.rotulo('onde pode pisar', [0, 0, 0], VERDE);
  p.rotulo('tracejado: o que o sensor mediu', m(9, -7));
  const muda = { aoMudar: () => { montar(); p.recomecar(); } };
  const modo = p.escolha('Onde ele pisa', [['centro', 'No centro do degrau'], ['quina', 'O mais perto da quina que a regra deixa']], muda), sigma = p.faixa('Erro do sensor', { min: 0.5, max: 5, passo: 0.5, valor: 1, unidade: 'cm', ...muda }), k = p.faixa('Desconto k', { min: 0, max: 3, passo: 1, valor: 2, ...muda }), sobe = p.faixa('Acaba de subir em', { min: 25, max: 75, passo: 5, valor: 50, unidade: '%', ...muda });
  const lf = p.leitura('Folga no centro'), lq = p.leitura('Pé fora da quina'), ls = p.leitura('Passa acima da quina'), lc = p.leitura('Passos');
  let alvo, sorteio, erro, t, dados, contado, resultado;
  const novo = () => { erro = sorteio.normal(0, sigma.valor); t = 0; contado = false; resultado = null; real.pontos([m(-28, 0), m(erro, 0), m(erro, ESPELHO), m(L + erro, ESPELHO), m(L + erro, 2 * ESPELHO), m(46, 2 * ESPELHO)]); };
  function montar() {
    alvo = alvoDe(modo.valor, sigma.valor, k.valor); const a = MEIO + k.valor * sigma.valor, b = L - a, meio = folga(L / 2, sigma.valor, k.valor);
    visto.pontos([m(-28, 0), m(0, 0), m(0, ESPELHO), m(L, ESPELHO), m(L, 2 * ESPELHO), m(46, 2 * ESPELHO)]);
    faixa.pontos(meio > 0 ? [m(a, ESPELHO - 1.4), m(b, ESPELHO - 1.4)] : []); nVe.visible = meio > 0; nVe.position.set(...m(L / 2, ESPELHO - 4.2));
    curva.pontos(alvo === null ? [] : Array.from({ length: 41 }, (_, i) => { const [x, z] = caminho(i / 40, alvo, sobe.valor / 100); return m(x, z + 0.8); }));
    lf(`${br(meio, 1)} cm`); lq(alvo === null ? 'não pisa' : `${br(100 * chance(alvo, sigma.valor), 1)}% das vezes`); ls(alvo === null ? 'não pisa' : `${br(folgaNaQuina(alvo, sobe.valor / 100), 1)} cm`);
  }
  p.inicio(() => { sorteio = sorteador(SEMENTE); dados = { bem: 0, mal: 0 }; montar(); novo(); });
  p.quadro((_, dt) => {
    t += Math.max(0, dt); if (t > 2.6) novo();
    let x = -15, z = 0;
    if (alvo !== null) {
      const u = Math.min(1, t / 1.3); let bateu = null;
      for (let i = 0; i <= 60 && bateu === null; i++) { const w = (u * i) / 60, [a, b] = caminho(w, alvo, sobe.valor / 100); if (a + MEIO > erro && a - MEIO < erro && b < ESPELHO - 0.05) bateu = w; }
      [x, z] = caminho(bateu ?? u, alvo, sobe.valor / 100);
      if (bateu === null && u === 1) z = ESPELHO + SOBRA * (1 - suave(Math.min(1, (t - 1.3) / 0.3)));
      if (bateu !== null) resultado = 'tropeçou na quina'; else if (t > 1.6) resultado = alvo - MEIO < erro ? 'parte do pé no vazio' : 'pisou inteiro';
    } else if (t > 0.6) resultado = 'recusou';
    if (resultado && !contado) { contado = true; if (alvo !== null) dados[resultado === 'pisou inteiro' ? 'bem' : 'mal']++; }
    const mal = resultado && resultado !== 'pisou inteiro' && alvo !== null; pe.material.color.set(mal ? COR.vermelho : COR.turquesa);
    pe.position.set(...m(x, z + 0.8)); canela.pontos([m(x - 2, z + 1.6), m(x - 4, z + 22)]); fala.visible = !!resultado; fala.texto(resultado ?? ''); fala.position.set(...m(x + 2, z + 27));
    lc(alvo === null ? 'nenhum' : `bons: ${dados.bem} · ruins: ${dados.mal}`);
  });
}
