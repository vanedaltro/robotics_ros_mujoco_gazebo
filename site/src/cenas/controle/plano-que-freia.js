import { br } from '../palco.js';
import { grafico, repetir } from './_comum.js';

export const descricao = 'Um pêndulo solto longe do ponto mais baixo, com um motor fraco. A cada 0,1 segundo o controlador planeja 16 comandos. Os gráficos mostram o ângulo, o plano da vez e o comando aplicado.';
export const dica = 'Repare no comando: ele muda de sinal antes de o pêndulo chegar. Baixe o limite do motor e compare com quem planeja sem saber do limite.';
export const opcoes = { plano: true, altura: 3.3, alvo: [0.55, 0, 0], proporcao: 1.4 };

const H = 0.1, N = 16, PASSOS = 60;
const passo = ([q, v], u) => [q + H * v, v + H * (u - Math.sin(q))];
/** Custo e gradiente do capítulo: uma ida e uma volta. */
export function custoEGradiente(us, x0) {
  const xs = [x0]; let custo = 0;
  for (const u of us) { const [q, v] = xs.at(-1); custo += q * q + 0.12 * v * v + 0.025 * u * u; xs.push(passo([q, v], u)); }
  const [qf, vf] = xs.at(-1); custo += 12 * qf * qf + 2 * vf * vf; let a = 24 * qf, b = 4 * vf; const grad = [];
  for (let k = us.length - 1; k >= 0; k--) { const [q, v] = xs[k]; grad[k] = 0.05 * us[k] + H * b; [a, b] = [2 * q + a - H * Math.cos(q) * b, 0.24 * v + H * a + b]; }
  return { custo, grad, xs };
}
/** Gradiente projetado com inércia (FISTA), com passo que encolhe se o custo não cair o prometido. */
export function planejar(us, x0, limite, voltas = 250) {
  const corta = (u) => Math.max(-limite, Math.min(limite, u)); let x = us.map(corta), y = x, t = 1, eta = 0.2;
  for (let i = 0; i < voltas; i++) {
    const { custo, grad } = custoEGradiente(y, x0); let novo, c;
    for (;;) { novo = y.map((u, k) => corta(u - eta * grad[k])); c = custoEGradiente(novo, x0).custo; const d = novo.map((u, k) => u - y[k]); if (eta < 1e-6 || c <= custo + d.reduce((s, v, k) => s + v * grad[k] + (v * v) / (2 * eta), 0) + 1e-12) break; eta /= 2; }
    const anda = novo.reduce((s, u, k) => s + (y[k] - u) * (u - x[k]), 0) > 0, t2 = anda ? 1 : (1 + Math.sqrt(1 + 4 * t * t)) / 2;
    y = anda ? novo : novo.map((u, k) => u + ((t - 1) / t2) * (u - x[k])); if (Math.max(...novo.map((u, k) => Math.abs(u - x[k]))) < 1e-7 && !anda) { x = novo; break; } x = novo; t = t2;
  }
  return x;
}
export function voar(q0, limite, sabe = true) {
  let x = [q0, 0], plano = Array(N).fill(0); const lista = [];
  for (let i = 0; i < PASSOS; i++) { plano = planejar(plano, x, sabe ? limite : 1e3); const u = Math.max(-limite, Math.min(limite, plano[0])); lista.push({ x, u, futuro: custoEGradiente(plano, x).xs }); x = passo(x, u); plano = [...plano.slice(1), plano.at(-1)]; }
  return lista;
}

export default function (p) {
  const { COR, THREE } = p, pendulo = p.adicionar(new THREE.Group()), C = 1.05; pendulo.position.set(-0.75, 0, 0.35);
  const haste = p.caixote(0.05, 0.05, C, COR.risco); haste.position.z = -C / 2; const peso = p.bola(0.13, COR.turquesa); peso.position.z = -C; pendulo.add(haste, peso); const eixo = p.roda(0.08, 0.15, COR.claro); eixo.position.set(-0.75, -0.05, 0.35);
  p.linha([[-0.75, 0.1, 0.35], [-0.75, 0.1, -1.05]], COR.amarelo, 1.5, { tracejada: true }); p.rotulo('alvo', [-0.75, 0, -1.2], COR.amarelo); const arco = p.linha([], COR.laranja, 4);
  const T = PASSOS * H, g = grafico(p, { em: [0.55, 0, 0.2], largura: 1.75, altura: 1.05, t: [0, T], v: [-1, 3] }), c = grafico(p, { em: [0.55, 0, -1.25], largura: 1.75, altura: 0.95, t: [0, T], v: [-3, 3] });
  g.nivel(0, COR.amarelo); c.nivel(0, COR.apagado); const tetos = [c.nivel(2, COR.vermelho), c.nivel(-2, COR.vermelho)]; p.rotulo('ângulo e plano', [0.55, 0, 1.38]).center.set(0, 0.5); p.rotulo('comando', [0.55, 0, -0.16]).center.set(0, 0.5);
  const feito = g.curva(COR.turquesa, 3), futuro = g.curva(COR.laranja, 2.5), comando = c.curva(COR.laranja, 3), ponto = g.marca(COR.claro, 0.025);
  const muda = { aoMudar: () => p.recomecar() };
  const limite = p.faixa('Limite do motor', { min: 0.4, max: 3, passo: 0.2, valor: 2, ...muda }), q0 = p.faixa('Ângulo inicial', { min: 0.4, max: 2.8, passo: 0.2, valor: 1, unidade: 'rad', ...muda }), sabe = p.escolha('Quem planeja', [['sim', 'Sabe do limite'], ['nao', 'Não sabe: corta depois']], muda);
  const la = p.leitura('Ângulo'), lu = p.leitura('Comando'), lp = p.leitura('Passa do alvo'), lt = p.leitura('Fica a menos de 0,05 rad'); let dados;
  p.inicio(() => {
    dados = voar(q0.valor, limite.valor, sabe.valor === 'sim'); tetos[0].em(limite.valor); tetos[1].em(-limite.valor); lp(`${br(Math.max(0, -Math.min(...dados.map((d) => d.x[0]))), 3)} rad`);
    let k = dados.length; while (k > 0 && Math.abs(dados[k - 1].x[0]) < 0.05) k--; lt(k < dados.length ? `após ${br(k * H, 1)} s` : 'não nesses 6 s');
  });
  repetir(p, T - H, (t) => {
    const k = Math.min(PASSOS - 1, Math.floor(t / H + 1e-9)), { x, u, futuro: f } = dados[k]; pendulo.rotation.y = -x[0]; feito.dados(dados.slice(0, k + 1).map((d, i) => [i * H, d.x[0]])); futuro.dados(f.map(([q], i) => [(k + i) * H, q]).filter(([s]) => s <= T)); ponto.em(k * H, x[0]);
    comando.dados(dados.slice(0, k + 1).flatMap((d, i) => [[i * H, d.u], [(i + 1) * H, d.u]])); const n = 16, giro = u * 0.45; arco.pontos(Array.from({ length: n + 1 }, (_, i) => { const a = x[0] + (giro * i) / n; return [-0.75 + 0.5 * Math.sin(a), -0.15, 0.35 - 0.5 * Math.cos(a)]; }));
    la(`${br(Math.abs(x[0]) < 0.005 ? 0 : x[0], 2)} rad`); lu(br(Math.abs(u) < 0.005 ? 0 : u, 2));
  });
}
