import { br } from '../palco.js';

export const descricao = 'Uma faixa dividida em cinco pedaços coloridos, cada um do tamanho do peso de uma partícula. Cinco ponteiros igualmente espaçados caem sobre ela e mostram quantas cópias cada partícula ganha.';
export const dica = 'Mexa no giro: A ganha sempre duas ou três cópias, nunca zero e nunca cinco. Aumente o peso da A e veja as outras desaparecerem.';
export const opcoes = { plano: true, altura: 3.6, alvo: [5, 0, 0.2], proporcao: 3 };
export const estatica = true;

export const copias = (pesos, giro) => { const n = pesos.length, saida = Array(n).fill(0); let j = 0, soma = pesos[0]; for (let i = 0; i < n; i++) { while (soma < (i + giro) / n && j < n - 1) soma += pesos[++j]; saida[j]++; } return saida; };
export default function (p) {
  const { COR } = p, cores = [COR.turquesa, COR.laranja, COR.amarelo, COR.vermelho, COR.claro], partes = cores.map((c) => p.caixote(1, 0.1, 0.7, c)), letras = [...'ABCDE'].map((s) => p.rotulo(s, [0, 0, 0], COR.claro)), setas = cores.map(() => p.seta([0, -0.2, 1.3], [0, -0.2, 0.4], COR.claro, 0.05));
  const giro = p.faixa('Giro da roleta', { min: 0.05, max: 0.95, passo: 0.05, valor: 0.25, aoMudar: mostrar }), a = p.faixa('Peso da A', { min: 0.2, max: 0.95, passo: 0.05, valor: 0.5, aoMudar: mostrar }), lc = p.leitura('Cópias'), le = p.leitura('Partículas que valem');
  function mostrar() {
    const w = [a.valor, ...[0.5, 0.3, 0.14, 0.06].map((v) => v * (1 - a.valor))], c = copias(w, giro.valor); let x = 0;
    w.forEach((v, i) => { partes[i].scale.x = 10 * v; partes[i].position.set(10 * x + 5 * v, 0, 0); letras[i].texto(v > 0.045 ? 'ABCDE'[i] : ''); letras[i].position.set(10 * x + 5 * v, -0.2, -0.62); x += v; });
    setas.forEach((s, i) => { const u = 2 * (i + giro.valor); s.mover([u, -0.2, 1.3], [u, -0.2, 0.4]); }); lc(c.map((v, i) => `${'ABCDE'[i]}${v}`).join(' ')); le(`${br(1 / w.reduce((s, v) => s + v * v, 0), 1)} de 5`); p.desenhar();
  }
  mostrar();
}
