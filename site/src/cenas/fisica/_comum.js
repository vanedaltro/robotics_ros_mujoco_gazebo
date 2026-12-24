// Ajuda das cenas de física.

/** Área de gráfico no plano xz. Devolve em(x, y): leva um valor ao ponto da cena, sem sair da moldura. titulo: 0 encosta o nome vertical à direita do eixo; 0.5 centraliza. */
export function grafico(p, { canto, largura, altura, xs, ys, nomes = [], titulo = 0.5 }) {
  const [cx, cy, cz] = canto;
  const entre = (v, [a, b]) => (Math.min(b, Math.max(a, v)) - a) / (b - a);
  const em = (x, y) => [cx + largura * entre(x, xs), cy, cz + altura * entre(y, ys)];
  p.linha([em(xs[0], 0), em(xs[1], 0)], p.COR.apagado, 1.5);
  p.linha([em(xs[0], ys[0]), em(xs[0], ys[1])], p.COR.apagado, 1.5);
  if (nomes[0]) p.rotulo(nomes[0], em(xs[1], 0)).center.set(1, -0.4);
  if (nomes[1]) p.rotulo(nomes[1], em(xs[0], ys[1])).center.set(titulo, 1.3);
  return em;
}

/** Mola em z, de comprimento 1. Mude o tamanho com mola.scale.z. */
export function mola(p, cor, raio = 0.16, voltas = 8) {
  const { THREE } = p;
  const pontos = Array.from({ length: voltas * 16 + 1 }, (_, i) => {
    const a = (i / 16) * 2 * Math.PI;
    return new THREE.Vector3(raio * Math.cos(a), raio * Math.sin(a), i / (voltas * 16));
  });
  return p.malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos), pontos.length, 0.022, 8), cor);
}

/** Rampa que desce para +x. O grupo gira em torno do pé, e as peças dentro dele usam x negativo rampa acima. */
export function rampa(p, comprimento, largura, pe) {
  const grupo = p.adicionar(new p.THREE.Group());
  grupo.position.set(...pe);
  const tabua = p.caixote(comprimento, largura, comprimento * 0.025, p.COR.risco);
  tabua.position.set(-comprimento / 2, 0, -comprimento * 0.0125);
  grupo.add(tabua);
  return grupo;
}

export const graus = (rad) => (rad * 180) / Math.PI;
export const rad = (g) => (g * Math.PI) / 180;
