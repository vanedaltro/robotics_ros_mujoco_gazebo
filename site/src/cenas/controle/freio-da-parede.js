import { br } from '../palco.js';

export const descricao = 'Um carrinho anda na direção de uma parede com um piloto que nunca freia. Embaixo, um gráfico da velocidade contra a distância até a parede: a barreira é uma linha que ele não pode cruzar.';
export const dica = 'Com inércia e a barreira "só distância", suba o alfa e veja a batida. Depois troque para a barreira que conta o freio.';
export const opcoes = { plano: true, altura: 4.4, alvo: [0, 0, 0.05], proporcao: 1.35 };

const H = 0.01, D0 = 3, NOMES = ['só distância', 'conta o freio', 'nenhuma'], X = (d) => 2.4 - 1.5 * d;
export const limite = (tipo, d, alfa) => (tipo === 2 ? 9 : tipo ? Math.sqrt(Math.max(0, 1.8 * (d - 0.02))) : alfa * d);
/** Um passo do carrinho com inércia. O piloto quer sempre 1 m/s e o motor dá no máximo 1 m/s². */
export function passo(tipo, d, v, alfa) {
  const quer = (1 - v) / 0.1, pode = tipo === 2 ? Infinity : tipo ? 0.9 * ((alfa * (d - 0.02 - (v * v) / 1.8)) / Math.max(v, 1e-6) - 1) : (alfa * d - v) / 0.05, u = Math.max(-1, Math.min(1, Math.min(quer, pode))), n = v + H * u; return [d - H * n, n];
}
export default function (p) {
  const { COR } = p, piso = 0.55, carro = p.caixote(0.5, 0.2, 0.28, COR.turquesa), rodas = [0, 1].map(() => p.roda(0.09, 0.22, COR.apagado)), G = (d, v) => [X(d), 0, -1.75 + 1.45 * v];
  p.linha([[-2.6, 0, piso], [2.4, 0, piso]], COR.apagado, 3); p.caixote(0.12, 0.2, 1, COR.apagado).position.set(2.46, 0, piso + 0.5); p.rotulo('parede', [2.2, 0, piso + 1.2], COR.claro);
  p.linha([[X(3.2), 0, -1.75], [2.4, 0, -1.75], [2.4, 0, -0.1]], COR.apagado, 2); p.rotulo('distância até a parede', [0, 0, -1.98], COR.claro); p.rotulo('1 m/s', [-1.75, 0, G(0, 1)[2] + 0.17], COR.claro);
  const borda = p.linha([], COR.laranja, 4), rastro = p.linha([], COR.turquesa, 4), ponto = p.bola(0.07, COR.claro), nb = p.rotulo('barreira', [0, 0, 0], COR.laranja); let tipo = 0, d, v, t, fim, resto, trilha, bateu;
  const b = p.botao('Barreira: só distância', () => { tipo = (tipo + 1) % 3; b.textContent = `Barreira: ${NOMES[tipo]}`; p.recomecar(); }, { destaque: true }), al = p.faixa('Alfa', { min: 0.5, max: 5, passo: 0.5, valor: 1, casas: 1, aoMudar: () => p.recomecar() }), lv = p.leitura('Velocidade'), ld = p.leitura('Distância'), lr = p.leitura('Resultado');
  function mostrar() {
    const x = X(d) - 0.25; carro.position.set(x, 0, piso + 0.27); rodas.forEach((r, i) => r.position.set(x + (i ? 0.15 : -0.15), -0.02, piso + 0.09)); carro.material.color.set(bateu ? COR.vermelho : COR.turquesa); ponto.position.set(...G(Math.max(0, d), v)); rastro.pontos(trilha);
    lv(`${br(bateu || v, 2)} m/s`); ld(`${br(100 * Math.max(0, d), 0)} cm`); lr(bateu ? `bateu a ${br(bateu, 2)} m/s` : v < 0.05 && t > 1 ? 'parou a tempo' : 'andando');
  }
  p.inicio(() => { d = D0; v = 1; t = fim = resto = bateu = 0; trilha = [G(d, v)]; const c = []; for (let k = 0; k <= 160; k++) { const x = (3.2 * k) / 160, l = limite(tipo, x, al.valor); if (l <= 1.12) c.push(G(x, l)); } borda.visible = nb.visible = tipo < 2; if (tipo < 2) { borda.pontos(c); const f = c[c.length - 1]; nb.position.set(f[0] - 0.35, -0.1, f[2] + 0.12); } mostrar(); });
  p.quadro((_, dt) => { if (dt <= 0) return; if (fim) { fim += dt; if (fim > 2) p.recomecar(); return; } for (resto += dt; resto >= H && !fim; resto -= H) { [d, v] = passo(tipo, d, v, al.valor); t += H; if (d <= 0) { bateu = Math.max(v, 0.005); fim = 1e-9; } else if (t > 9) fim = 1e-9; } trilha.push(G(Math.max(0, d), v)); mostrar(); });
}
