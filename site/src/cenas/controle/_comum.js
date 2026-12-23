// Ajuda comum das cenas de braços e de controle: gráfico e repetição.

/** Quadro de gráfico em pé, no plano xz. `em` é o canto de baixo à esquerda. */
export function grafico(p, { em: [x0, y0, z0], largura, altura, t: [t0, t1], v: [v0, v1] }) {
  const g = {
    v: [v0, v1], t: [t0, t1],
    ponto(t, v) {
      const [a, b] = g.v, [c, d] = g.t, fv = Math.min(1, Math.max(0, (v - a) / (b - a)));
      return [x0 + (largura * (t - c)) / (d - c), y0, z0 + altura * fv];
    },
    /** Linha com .dados([[t, v], ...]). */
    curva(cor, grossura = 3, opcoes) {
      const linha = p.linha([], cor, grossura, opcoes);
      linha.dados = (pares) => linha.pontos(pares.map(([t, v]) => g.ponto(t, v)));
      return linha;
    },
    marca(cor, raio = 0.02 * largura) { const b = p.bola(raio, cor); b.em = (t, v) => b.position.set(...g.ponto(t, v)); return b; },
    /** Linha horizontal tracejada, com nome depois da ponta direita. */
    nivel(v, cor, nome) {
      const linha = g.curva(cor, 1.5, { tracejada: true });
      const rotulo = nome && p.rotulo(nome, [0, 0, 0], cor);
      linha.em = (novo) => { linha.dados([[g.t[0], novo], [g.t[1], novo]]); rotulo?.position.set(x0 + largura * 1.12, y0, g.ponto(0, novo)[2]); };
      linha.em(v);
      return linha;
    },
  };
  p.linha([[x0, y0, z0 + altura], [x0, y0, z0], [x0 + largura, y0, z0]], p.COR.apagado, 1.5);
  return g;
}

/** Repete a mesma animação: fn(t) com t de 0 a `duracao`, e uma pausa no fim antes de voltar. */
export function repetir(p, duracao, fn, { ritmo = 1, pausa = 1 } = {}) {
  let t = 0;
  p.inicio(() => { t = 0; });
  p.quadro((_, dt) => {
    t = Math.max(0, t + dt * ritmo); // o primeiro quadro pode vir com dt levemente negativo
    if (t > duracao + pausa * ritmo) t = 0;
    fn(Math.min(t, duracao));
  });
}

/** Um ponto a cada `n`, para a linha do gráfico não carregar milhares de vértices. */
export const ralear = (lista, n) => lista.filter((_, i) => i % n === 0);
