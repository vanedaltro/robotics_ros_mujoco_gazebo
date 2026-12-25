import { br } from '../palco.js';
import { parede, peca } from './_viga.js';

export const descricao = 'Uma barra presa na parede com um peso na ponta. A área do corte é sempre a mesma: quando a altura cresce, a largura diminui. A barra alta quase não desce.';
export const dica = 'Comece com 5 mm de altura, a régua deitada. Suba até 20 mm: o plástico é o mesmo, e a ponta para de descer.';
export const opcoes = { camera: [1.9, -3.7, 1.25], alvo: [0, 0, -0.05], proporcao: 1.55 };
export const estatica = true;

const L = 100, AREA = 100, F = 20, E = 3000, X = 0.024, X0 = -1.2, LIMITE = 30; // mm, mm², N, MPa

export default function (p) {
  const { COR } = p; parede(p, X0); const barra = peca(p), neutra = p.linha([], COR.claro, 2, { tracejada: true }), massa = p.roda(0.17, 0.3, COR.laranja), fio = p.linha([], COR.claro, 2);
  massa.rotation.x = Math.PI / 2; const nm = p.rotulo('20 N', [0, 0, 0], COR.laranja), topo = p.rotulo('estica', [X0 + 0.5, 0, 0], COR.apagado), baixo = p.rotulo('encolhe', [X0 + 0.5, 0, 0], COR.apagado);
  const h = p.faixa('Altura da barra', { min: 5, max: 20, passo: 0.5, valor: 5, unidade: 'mm', aoMudar: mostrar });
  const lb = p.leitura('Largura'), ld = p.leitura('A ponta desce'), ls = p.leitura('Tensão na base');
  function mostrar() {
    const b = AREA / h.valor, I = (b * h.valor ** 3) / 12, w = (x) => (F * x * x * (3 * L - x)) / (6 * E * I), g = (x) => (F * x * (2 * L - x)) / (2 * E * I), base = (F * L * h.valor) / 2 / I;
    barra.formar((s, u, v) => { const x = s * L, y = (v * h.valor) / 2; return { em: [X0 + (x + y * g(x)) * X, (u * b * X) / 2, (y - w(x)) * X], tom: (base * (1 - s) * Math.abs(v)) / LIMITE }; });
    neutra.pontos(Array.from({ length: 31 }, (_, i) => { const x = (i * L) / 30; return [X0 + x * X, (-b * X) / 2 - 0.004, -w(x) * X]; }));
    const xp = X0 + 0.95 * L * X, z = (-w(0.95 * L) - h.valor / 2) * X; fio.pontos([[xp, 0, z], [xp, 0, z - 0.25]]); massa.position.set(xp, 0, z - 0.4); nm.position.set(xp + 0.38, 0, z - 0.4);
    topo.position.set(X0 + 0.45, 0, (h.valor / 2) * X + 0.2); baixo.position.set(X0 + 0.45, 0, (-h.valor / 2) * X - 0.24);
    lb(`${br(b, 1)} mm`); ld(`${br(w(L), 2)} mm`); ls(`${br(base, 0)} MPa`); p.desenhar();
  }
  mostrar();
}
