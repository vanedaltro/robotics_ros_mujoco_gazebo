import { br } from '../palco.js';

export const descricao = 'Dois motores empurram a mesma caixa. Ao lado, um mapa com a força de cada um: a área permitida, a reta das divisões que somam a demanda e a curva de custo que encosta na resposta.';
export const dica = 'Suba a demanda devagar. Em 6 N o ponto encosta na parede do motor 1, e dali em diante só o motor 2 cresce. Passe de 9 N e a reta sai da área.';
export const opcoes = { plano: true, altura: 3, alvo: [0.1, 0, 0.1], proporcao: 1.45 };
export const estatica = true;

/** Minimiza F1² + preco·F2² com F1 + F2 = d e os dois limites. null: não há resposta. */
export function repartir(d, l1 = 4, l2 = 5, preco = 2) {
  if (d > l1 + l2 + 1e-9) return null;
  const livre = (preco * d) / (1 + preco), f1 = Math.min(l1, d, Math.max(0, d - l2, livre)), f2 = d - f1;
  const inclina = 2 * preco * f2 - 2 * f1; // quanto o custo cairia por newton passado do motor 2 ao 1
  return { f1, f2, custo: f1 * f1 + preco * f2 * f2, livre, mu1: f1 > l1 - 1e-9 ? Math.max(0, inclina) : 0, mu2: f2 > l2 - 1e-9 ? Math.max(0, -inclina) : 0 };
}

export default function (p) {
  const { COR } = p, E = 0.27, O = [0.15, -1.05], em = (a, b, y = 0) => [O[0] + a * E, y, O[1] + b * E], N = 7.6;
  p.linha([em(0, N), em(0, 0), em(N, 0)], COR.apagado, 1.5); p.rotulo('F₁', em(N, 0)).center.set(1, -0.4); p.rotulo('F₂', em(0, N)).center.set(1.4, 0.6);
  const area = p.caixote(1, 0.01, 1, COR.turquesa); area.material.transparent = true; area.material.opacity = 0.22; const borda = p.linha([], COR.turquesa, 2), reta = p.linha([], COR.amarelo, 3), nivel = p.linha([], COR.laranja, 2.5), ponto = p.bola(0.06, COR.claro), livre = p.bola(0.045, COR.apagado);
  const caixa = p.caixote(0.5, 0.4, 0.9, COR.risco); caixa.position.set(-0.45, 0, 0.1); const chao = p.caixote(1.5, 0.5, 0.03, COR.apagado); chao.position.set(-0.85, 0, -0.37);
  const setas = [COR.turquesa, COR.laranja].map((c) => p.seta([0, 0, 0], [1, 0, 0], c, 0.03)), nomes = [0.33, -0.12].map((z, i) => { const r = p.rotulo('', [-0.74, 0, z + 0.16], i ? COR.laranja : COR.turquesa); r.center.set(1, 0.5); return r; }), aviso = p.rotulo('', [-1.62, 0, 0.8], COR.vermelho); aviso.center.set(0, 0.5);
  const muda = { aoMudar: atualizar };
  const d = p.faixa('Demanda', { min: 0.5, max: 10, passo: 0.5, valor: 3, unidade: 'N', ...muda }), l1 = p.faixa('Limite do motor 1', { min: 1, max: 6, passo: 0.5, valor: 4, unidade: 'N', ...muda }), l2 = p.faixa('Limite do motor 2', { min: 1, max: 6, passo: 0.5, valor: 5, unidade: 'N', ...muda }), preco = p.faixa('Preço do motor 2', { min: 1, max: 4, passo: 0.5, valor: 2, unidade: '×', ...muda });
  const lc = p.leitura('Custo'), l3 = p.leitura('Vale 1 N a mais no motor 1'), l4 = p.leitura('Vale 1 N a mais no motor 2');
  function atualizar() {
    const D = d.valor, a = l1.valor, b = l2.valor, w = preco.valor, r = repartir(D, a, b, w); area.scale.set(a * E, 1, b * E); area.position.set(...em(a / 2, b / 2, 0.1)); borda.pontos([em(0, 0), em(a, 0), em(a, b), em(0, b), em(0, 0)]);
    const x0 = Math.max(0, D - N), x1 = Math.min(N, D); reta.pontos([em(x0, D - x0, -0.05), em(x1, D - x1, -0.05)]); setas.forEach((s) => { s.visible = !!r; }); ponto.visible = nivel.visible = !!r;
    const f = (w * D) / (1 + w); livre.position.set(...em(Math.min(N, f), Math.min(N, D - f), -0.08));
    if (r) {
      ponto.position.set(...em(r.f1, r.f2, -0.12)); const R = Math.sqrt(r.custo); nivel.pontos(Array.from({ length: 49 }, (_, i) => { const t = (i / 48) * Math.PI / 2; return [R * Math.cos(t), (R * Math.sin(t)) / Math.sqrt(w)]; }).filter(([x, z]) => x <= N && z <= N).map(([x, z]) => em(x, z, -0.03)));
      [r.f1, r.f2].forEach((v, i) => { const z = i ? -0.12 : 0.33, s = Math.max(0.02, v * 0.16); setas[i].mover([-0.72 - s, 0, z], [-0.72, 0, z]); nomes[i].texto(`motor ${i + 1}: ${br(v, 2)} N`); });
    } else nomes.forEach((n, i) => n.texto(`motor ${i + 1}: —`));
    aviso.texto(r ? '' : 'impossível: falta motor'); lc(r ? br(r.custo, 2) : 'não existe'); l3(r ? br(r.mu1, 1) : '—'); l4(r ? br(r.mu2, 1) : '—'); p.desenhar();
  }
  atualizar();
}
