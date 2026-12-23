// Peças que as cenas de voo dividem. Corpo com x no nariz, y à esquerda e z para cima.

export const GRAU = Math.PI / 180;

/** Muda a cor de uma seta do palco. */
export const pintar = (seta, cor) => seta.children.forEach((parte) => parte.material.color.set(cor));

/** Drone em cruz: rotor 1 na frente, 2 à esquerda, 3 atrás, 4 à direita. O braço da frente é turquesa. */
export function montarDrone(p, braco = 0.2) {
  const { THREE, COR } = p, grupo = p.adicionar(new THREE.Group());
  grupo.add(p.caixote(braco * 0.55, braco * 0.55, braco * 0.22, COR.claro));
  const rotores = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y], i) => {
    const haste = p.caixote(braco, braco * 0.09, braco * 0.07, i === 0 ? COR.turquesa : COR.apagado);
    haste.position.set((x * braco) / 2, (y * braco) / 2, 0);
    haste.rotation.z = (i * Math.PI) / 2;
    const helice = p.caixote(braco * 0.95, braco * 0.09, braco * 0.02, COR.claro);
    helice.position.set(x * braco, y * braco, braco * 0.16);
    const eixo = p.malha(new THREE.CylinderGeometry(braco * 0.06, braco * 0.06, braco * 0.2, 16), COR.apagado);
    eixo.position.set(x * braco, y * braco, braco * 0.06); eixo.rotation.x = Math.PI / 2;
    const disco = p.malha(new THREE.CircleGeometry(braco * 0.48, 32), COR.claro, { transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false });
    disco.position.copy(helice.position);
    grupo.add(haste, eixo, helice, disco);
    return helice;
  });
  /** Gira as hélices em câmera lenta: 1 e 3 num sentido, 2 e 4 no outro. */
  const girar = (dt, rotacoes = [500, 500, 500, 500]) => rotores.forEach((h, i) => { h.rotation.z += (i % 2 ? 1 : -1) * rotacoes[i] * 0.02 * dt; });
  return { grupo, rotores, girar };
}

/** Avião didático: 2 m de envergadura. As superfícies seguem os sinais do capítulo V10. */
export function montarAviao(p) {
  const { THREE, COR } = p, grupo = p.adicionar(new THREE.Group());
  const peca = (x, y, z, cor, pos) => { const c = p.caixote(x, y, z, cor); c.position.set(...pos); grupo.add(c); return c; };
  const corpo = p.malha(new THREE.CapsuleGeometry(0.075, 0.95, 8, 20), COR.claro);
  corpo.rotation.z = Math.PI / 2; corpo.position.x = -0.2; grupo.add(corpo);
  peca(0.2, 2, 0.025, COR.claro, [0.05, 0, 0.05]);
  peca(0.13, 0.66, 0.018, COR.claro, [-0.66, 0, 0.03]);
  peca(0.14, 0.018, 0.26, COR.claro, [-0.66, 0, 0.17]);
  // Cada superfície é uma chapa presa à dobradiça pela borda da frente.
  const superficie = (x, y, z, dobradica) => {
    const eixo = new THREE.Group(), chapa = p.caixote(x, y, z, COR.laranja);
    chapa.position.x = -x / 2; eixo.add(chapa); eixo.position.set(...dobradica); grupo.add(eixo);
    return eixo;
  };
  const esquerdo = superficie(0.075, 0.6, 0.02, [-0.05, 0.68, 0.05]), direito = superficie(0.075, 0.6, 0.02, [-0.05, -0.68, 0.05]);
  const cauda = superficie(0.08, 0.66, 0.016, [-0.725, 0, 0.03]), leme = superficie(0.08, 0.016, 0.24, [-0.73, 0, 0.18]);
  const helice = peca(0.015, 0.42, 0.035, COR.apagado, [0.36, 0, 0]);
  const defletir = (profundor, aileron, lemeRad) => {
    cauda.rotation.y = -profundor; esquerdo.rotation.y = -aileron; direito.rotation.y = aileron; leme.rotation.z = -lemeRad;
  };
  return { grupo, helice, defletir };
}

/** Linha com os últimos pontos do caminho. */
export function rastro(p, cor, maximo = 160, largura = 2.5) {
  const linha = p.linha([], cor, largura), pontos = [];
  return {
    limpar() { pontos.length = 0; linha.pontos([]); },
    marcar(ponto, distancia = 0.02) {
      const fim = pontos.at(-1);
      if (fim && Math.hypot(ponto[0] - fim[0], ponto[1] - fim[1], ponto[2] - fim[2]) < distancia) return;
      pontos.push([...ponto]);
      if (pontos.length > maximo) pontos.shift();
      linha.pontos(pontos);
    },
  };
}
