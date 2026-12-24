import { br } from '../palco.js';

export const descricao = 'Um gráfico de velocidade por tensão com quatro medidas e uma reta. Em cada medida há um quadrado cujo lado é o erro da reta naquele ponto. A soma das áreas é o que os mínimos quadrados minimizam.';
export const dica = 'Tente chegar na menor soma mexendo nos dois controles. Depois aperte Melhor reta e compare. Com a leitura maluca, veja um ponto só arrastar a reta de todos.';
export const opcoes = { plano: true, altura: 3.5, alvo: [1.85, 0, 0.82], proporcao: 1.3 };
export const estatica = true;

export const BOAS = [[2, 0.31], [4, 0.72], [6, 1.09], [8, 1.52]], MALUCA = [10, 0];
export const soma = (pontos, a, c) => pontos.reduce((s, [t, v]) => s + (v - a * t - c) ** 2, 0);
/** Reta de menor soma de quadrados. */
export function melhor(pontos) {
  const n = pontos.length, s = (f) => pontos.reduce((acc, q) => acc + f(q), 0), t = s((q) => q[0]), v = s((q) => q[1]), tt = s((q) => q[0] ** 2), tv = s((q) => q[0] * q[1]);
  const a = (n * tv - t * v) / (n * tt - t * t); return [a, (v - a * t) / n];
}

export default function (p) {
  const { COR, THREE } = p, X = (t) => 0.36 * t, Z = (v) => v; // 1 m/s = 1 unidade; os quadrados saem quadrados na tela
  p.linha([[0, 0.05, 0], [X(10.8), 0.05, 0]], COR.risco, 2); p.linha([[0, 0.05, -0.25], [0, 0.05, 2.1]], COR.risco, 2);
  for (const t of [2, 4, 6, 8, 10]) { p.linha([[X(t), 0.05, 0], [X(t), 0.05, 2]], COR.risco, 0.7); p.rotulo(`${t} V`, [X(t), 0, -0.15], COR.apagado); }
  for (const v of [0.5, 1, 1.5, 2]) p.rotulo(`${br(v, 1)}`, [-0.2, 0, v], COR.apagado);
  p.rotulo('m/s', [-0.2, 0, 2.25], COR.apagado);
  const reta = p.linha([], COR.laranja, 4);
  const itens = [...BOAS, MALUCA].map(([t, v]) => {
    const q = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: COR.turquesa, transparent: true, opacity: 0.35, side: 2 }))); q.rotation.x = Math.PI / 2;
    const b = p.bola(0.05, COR.claro); b.position.set(X(t), -0.1, Z(v)); return { q, b, borda: p.linha([], COR.turquesa, 2) };
  });

  let maluca = false;
  const a = p.faixa('Inclinação a (m/s por V)', { min: 0, max: 0.35, passo: 0.001, valor: 0.12, casas: 3, aoMudar: mostrar });
  const c = p.faixa('Partida c', { min: -0.5, max: 1, passo: 0.001, valor: 0.35, casas: 3, unidade: 'm/s', aoMudar: mostrar });
  p.botao('Melhor reta', () => { const [ma, mc] = melhor(pontos()); a.definir(ma); c.definir(mc); mostrar(); }, { destaque: true });
  const bm = p.botao('Ligar a leitura maluca', () => { maluca = !maluca; bm.textContent = maluca ? 'Desligar a leitura maluca' : 'Ligar a leitura maluca'; mostrar(); });
  const ls = p.leitura('Soma dos quadrados'), lm = p.leitura('A menor possível');
  const pontos = () => (maluca ? [...BOAS, MALUCA] : BOAS);
  function mostrar() {
    const lista = pontos(), f = (t) => a.valor * t + c.valor;
    reta.pontos([[X(0), -0.05, f(0)], [X(10.8), -0.05, f(10.8)]]);
    itens.forEach(({ q, b, borda }, k) => {
      const dado = lista[k]; q.visible = b.visible = borda.visible = !!dado; if (!dado) return;
      const [t, v] = dado, lado = Math.max(0.002, Math.abs(v - f(t))), x = X(t), z0 = Math.min(v, f(t)), dir = k === 4 ? -1 : 1, cor = k === 4 ? COR.vermelho : COR.turquesa;
      q.scale.set(lado, lado, 1); q.position.set(x + (dir * lado) / 2, 0, z0 + lado / 2); q.material.color.setHex(cor); borda.material.color.setHex(cor);
      borda.pontos([[x, -0.02, z0], [x + dir * lado, -0.02, z0], [x + dir * lado, -0.02, z0 + lado], [x, -0.02, z0 + lado], [x, -0.02, z0]]);
    });
    ls(br(soma(lista, a.valor, c.valor), 4)); lm(br(soma(lista, ...melhor(lista)), 4)); p.desenhar();
  }
  mostrar();
}
