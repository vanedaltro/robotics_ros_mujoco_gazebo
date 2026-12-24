import { br } from '../palco.js';
import { grafico } from '../fisica/_comum.js';
import { varrer } from './_comum.js';

export const descricao = 'Dois robôs em faixas paralelas. O segundo repete o movimento do primeiro com atraso, e o gráfico dele é o mesmo desenho, empurrado para a direita.';
export const dica = 'Pare em 5 s com atraso de 3: o laranja está onde o turquesa esteve em 2 s. O menos em t − 3 é olhar para trás no tempo, e o desenho vai para a direita.';
export const opcoes = { plano: true, altura: 6.2, alvo: [0, 0, 0] };

const f = (t) => (t < 0 ? 0 : t < 2 ? 2 * t : t < 5 ? 4 : t < 8 ? 9 - t : 1), QUINAS = [0, 2, 5, 8], FIM = 12;
const X = (m) => -3.4 + 1.7 * m;

export default function (p) {
  const { COR } = p;
  for (const z of [1.55, 2.3]) p.linha([[X(-0.4), 0, z], [X(4.4), 0, z]], COR.risco, 2);
  for (let m = 0; m <= 4; m++) p.rotulo(`${m} m`, [X(m), 0, 1.28]);
  const robo = (cor, z) => { const c = p.caixote(0.6, 0.2, 0.36, cor); c.position.z = z + 0.2; return c; };
  const A = robo(COR.turquesa, 2.3), B = robo(COR.laranja, 1.55);
  const g = grafico(p, { canto: [-4.2, 0, -2.5], largura: 8.4, altura: 2.9, titulo: 0, xs: [0, FIM], ys: [0, 4.6], nomes: ['', 'posição (m)'] });
  for (let t = 2; t <= FIM; t += 2) p.rotulo(`${t} s`, [g(t, 0)[0], 0, -2.72]);
  p.linha([...QUINAS, FIM].map((t) => g(t, f(t))), COR.turquesa, 4);
  const copia = p.linha([], COR.laranja, 4), cursor = p.linha([], COR.apagado, 1.5), pA = p.bola(0.1, COR.turquesa), pB = p.bola(0.1, COR.laranja);
  const salto = p.seta([0, 0, 0], [1, 0, 0], COR.claro, 0.035), nome = p.rotulo('', [0, 0, 0]);

  const vai = varrer(p, FIM, 1.5);
  const c = p.faixa('Atraso', { min: 0, max: 4, passo: 0.5, valor: 3, unidade: 's' });
  const tempo = vai.em(p.faixa('Tempo t', { min: 0, max: FIM, passo: 0.05, valor: 0, unidade: 's', casas: 1, aoMudar: vai.parar }));
  const lerA = p.leitura('Turquesa: f(t)'), lerB = p.leitura('Laranja: f(t − atraso)');
  p.quadro(() => {
    const t = tempo.valor, d = c.valor;
    A.position.x = X(f(t)); B.position.x = X(f(t - d));
    copia.pontos([[0, 0], ...QUINAS.map((q) => [q + d, f(q)]), [FIM, f(FIM - d)]].map(([a, b]) => { const [x, , z] = g(a, b); return [x, 0.1, z]; }));
    cursor.pontos([g(t, 0), g(t, 4.6)]); pA.position.set(...g(t, f(t))); pB.position.set(...g(t, f(t - d)));
    const [x1, , z] = g(1, 2), [x2] = g(1 + d, 2);
    salto.mover([x1, -0.2, z], [x2, -0.2, z]); nome.position.set((x1 + x2) / 2, 0, z - 0.25); nome.texto(`${br(d, 1)} s`); nome.visible = d > 0.6;
    lerA(`${br(f(t), 1)} m`); lerB(`${br(f(t - d), 1)} m`);
  });
}
