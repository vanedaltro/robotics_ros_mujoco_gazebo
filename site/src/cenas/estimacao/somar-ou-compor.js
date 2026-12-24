import { br } from '../palco.js';

export const descricao = 'Duas caixas recebem os mesmos girinhos. Na laranja, cada girinho é somado aos nove números da matriz, e ela incha. Na turquesa, os giros são compostos, e ela continua do mesmo tamanho.';
export const dica = 'Aplique as correções uma a uma. Depois diminua o tamanho de cada uma: o estrago encolhe, mas não some.';
export const opcoes = { camera: [0, -4.6, 4], alvo: [0, -0.2, 0.1], proporcao: 1.45 };
export const estatica = true;

/** Quanto a matriz somada incha: cada passo multiplica o tamanho por √(1 + giro²). */
export const inchaco = (graus, vezes) => (1 + (graus * Math.PI / 180) ** 2) ** (vezes / 2);

export default function (p) {
  const { THREE, COR } = p, LADO = 1.1;
  const caixa = (x, cor, nome) => {
    const g = p.adicionar(new THREE.Group()), c = p.caixote(LADO, LADO * 0.62, 0.35, cor), nariz = p.caixote(0.34, 0.12, 0.12, COR.claro);
    c.position.z = 0.25; nariz.position.set(LADO / 2 + 0.17, 0, 0.25); g.add(c, nariz); g.position.x = x; p.rotulo(nome, [x, -1.55, 0], cor); return g;
  };
  const somada = caixa(-1.6, COR.laranja, 'somando'), composta = caixa(1.6, COR.turquesa, 'compondo');
  const molde = [-1.6, 1.6].map((x) => p.linha([], COR.claro, 2, { tracejada: true }));
  const vezes = p.faixa('Correções aplicadas', { min: 0, max: 36, passo: 1, valor: 12, casas: 0, aoMudar: mostrar }), giro = p.faixa('Tamanho de cada uma', { min: 1, max: 10, passo: 1, valor: 10, unidade: '°', aoMudar: mostrar });
  const ls = p.leitura('Tamanho, somando'), lc = p.leitura('Tamanho, compondo'), la = p.leitura('Giro composto');
  function mostrar() {
    const d = (giro.valor * Math.PI) / 180, n = vezes.valor, k = inchaco(giro.valor, n);
    somada.rotation.z = n * Math.atan(d); somada.scale.set(k, k, 1); composta.rotation.z = n * d;
    molde.forEach((m, i) => { const a = i ? n * d : n * Math.atan(d), X = i ? 1.6 : -1.6, w = LADO / 2, h = LADO * 0.31, c = Math.cos(a), s = Math.sin(a); m.pontos([[w, h], [-w, h], [-w, -h], [w, -h], [w, h]].map(([x, y]) => [X + c * x - s * y, s * x + c * y, 0.432])); });
    ls(`${br(k, 2)} ×`); lc('1,00 ×'); la(`${br(n * giro.valor, 0)}°`); p.desenhar();
  }
  mostrar();
}
