import { br } from '../palco.js';

export const descricao = 'Uma pergunta, em amarelo, e três chaves, como setas saindo do centro. Barras mostram quanto cada chave combina com a pergunta, e uma barra final mostra a mistura das cores das três fichas.';
export const dica = 'Gire a pergunta: a ficha cuja chave aponta para o mesmo lado ganha mais peso. Aumente o tamanho da pergunta e a escolha fica decidida; diminua, e ela ouve todo mundo por igual.';
export const opcoes = { plano: true, altura: 3.1, alvo: [0, 0, 0], proporcao: 1.6 };
export const estatica = true;

const CHAVES = [['outro copo', [1.2, 0.8]], ['caixa', [-0.9, 0.6]], ['mesa vazia', [0.1, -0.2]]];
export const pesar = (q) => { const n = CHAVES.map(([, c]) => (q[0] * c[0] + q[1] * c[1]) / Math.SQRT2), e = n.map(Math.exp), s = e.reduce((a, b) => a + b); return { notas: n, pesos: e.map((v) => v / s) }; };
export default function (p) {
  const { COR, THREE } = p, cores = [COR.turquesa, COR.laranja, COR.apagado], CX = -1.2, E = 0.78, plano = (w, h, cor) => { const m = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: cor, side: 2 }))); m.rotation.x = Math.PI / 2; return m; };
  p.linha(Array.from({ length: 65 }, (_, k) => [CX + 1.15 * Math.cos((k * Math.PI) / 32), 0, 1.15 * Math.sin((k * Math.PI) / 32)]), COR.risco, 1.5);
  CHAVES.forEach(([nome, [x, y]], k) => { p.seta([CX, 0, 0], [CX + E * x, 0, E * y], cores[k], 0.022); p.rotulo(nome, [CX + E * x + (k === 0 ? -0.05 : 0), 0, E * y + (k === 2 ? -0.16 : 0.14)], cores[k]); });
  const seta = p.seta([CX, -0.1, 0], [CX + 1, -0.1, 0], COR.amarelo, 0.03), nome = p.rotulo('pergunta', [0, 0, 0], COR.amarelo);
  const barras = CHAVES.map(([n], k) => { const z = 0.95 - 0.5 * k; p.rotulo(n, [0.75, 0, z + 0.17], cores[k]); return { b: plano(1, 0.17, cores[k]), r: p.rotulo('', [1.85, 0, z + 0.17], COR.claro), z }; });
  p.rotulo('nota → peso', [1.85, 0, 1.36], COR.apagado); p.rotulo('resposta: a mistura', [0.95, 0, -0.63], COR.claro); const mistura = [0, 1, 2].map((k) => plano(1, 0.3, cores[k]));
  const ang = p.faixa('Direção da pergunta', { min: -180, max: 180, passo: 1, valor: 27, unidade: '°', aoMudar: mostrar }), tam = p.faixa('Tamanho da pergunta', { min: 0.1, max: 5, passo: 0.1, valor: 1.1, aoMudar: mostrar });
  const lg = p.leitura('Quem mais pesa'), lp = p.leitura('Soma dos pesos');
  function mostrar() {
    const a = (ang.valor * Math.PI) / 180, q = [tam.valor * Math.cos(a), tam.valor * Math.sin(a)], { notas, pesos } = pesar(q), r = Math.min(1.15, E * tam.valor) ; let x = 0.35;
    seta.mover([CX, -0.1, 0], [CX + r * Math.cos(a), -0.1, r * Math.sin(a)]); nome.position.set(CX + (r + 0.12) * Math.cos(a), -0.1, (r + 0.18) * Math.sin(a) - (ang.valor > 0 && ang.valor < 60 ? 0.12 : 0));
    barras.forEach(({ b, r: t, z }, k) => { const w = Math.max(0.01, 1.9 * pesos[k]); b.scale.x = w; b.position.set(0.35 + w / 2, 0, z); t.texto(`${br(notas[k], 2)} → ${br(pesos[k], 2)}`); mistura[k].scale.x = w; mistura[k].position.set(x + w / 2, 0, -0.95); x += w; });
    const g = pesos.indexOf(Math.max(...pesos)); lg(`${CHAVES[g][0]}, ${br(100 * pesos[g], 0)}%`); lp(br(pesos.reduce((s, v) => s + v), 2)); p.desenhar();
  }
  mostrar();
}
