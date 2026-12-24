// Peças das bancadas do quadrotor: hélice, barra com dois motores e haste-guia. x à frente, y à esquerda, z para cima.

export const G = 9.81, KF = 1e-5, C = 0.015, D = 0.2; // m/s², N·s²/rad², N·m por N, m
export const BARRA = { massa: 0.6, inercia: 0.02 }; // kg, kg·m²

/** Hélice com motor, com o pé em z = 0. girar(dt, rotacao) gira em câmera lenta; sentido 1 é anti-horário visto de cima. */
export function montarHelice(p, tamanho = 0.19) {
  const { THREE, COR } = p, grupo = new THREE.Group();
  const motor = p.malha(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 20), COR.apagado); motor.rotation.x = Math.PI / 2; motor.position.z = 0.025;
  const pa = p.caixote(tamanho, 0.02, 0.005, COR.claro); pa.position.z = 0.054;
  const disco = p.malha(new THREE.CircleGeometry(tamanho / 2, 36), COR.claro, { transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }); disco.position.z = 0.054;
  grupo.add(motor, pa, disco); p.adicionar(grupo);
  return { grupo, girar: (dt, rotacao, sentido = 1) => { pa.rotation.z += sentido * rotacao * 0.02 * dt; } };
}

/** Barra ao longo de y com um motor em cada ponta. O lado esquerdo, +y, é turquesa. */
export function montarBarra(p) {
  const { THREE, COR } = p, grupo = p.adicionar(new THREE.Group());
  const miolo = p.caixote(0.09, 0.09, 0.05, COR.claro); grupo.add(miolo);
  const helices = [1, -1].map((lado) => {
    const braco = p.caixote(0.022, D, 0.018, lado > 0 ? COR.turquesa : COR.apagado); braco.position.y = (lado * D) / 2;
    const h = montarHelice(p); h.grupo.position.set(0, lado * D, 0.005); grupo.add(braco, h.grupo);
    return h;
  });
  return { grupo, helices };
}

/** Haste vertical com um batente em cada ponta. */
export function montarHaste(p, altura, raio = 0.009) {
  const { THREE, COR } = p, grupo = p.adicionar(new THREE.Group());
  const vara = p.malha(new THREE.CylinderGeometry(raio, raio, altura, 16), COR.risco); vara.rotation.x = Math.PI / 2; vara.position.z = altura / 2;
  const base = p.malha(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 32), COR.risco); base.rotation.x = Math.PI / 2; base.position.z = 0.01;
  const topo = p.bola(raio * 2.2, COR.risco); topo.position.z = altura;
  grupo.add(vara, base, topo);
  return grupo;
}

/** Seta curva em torno de +z. dobrar(angulo) desenha o arco: positivo é anti-horário visto de cima. */
export function setaCurva(p, cor, raio, z, pai) {
  const linha = p.linha([], cor, 4), ponta = p.seta([0, 0, 0], [0, 0, 1], cor, 0.007);
  pai.add(linha, ponta);
  return (angulo) => {
    if (Math.abs(angulo) < 0.05) { linha.pontos([]); ponta.visible = false; return; }
    const em = (a) => [raio * Math.cos(a), raio * Math.sin(a), z], s = Math.sign(angulo), n = 24;
    linha.pontos(Array.from({ length: n + 1 }, (_, i) => em((angulo * i) / n)));
    const [x, y] = em(angulo); ponta.mover([x, y, z], [x - s * 0.05 * Math.sin(angulo), y + s * 0.05 * Math.cos(angulo), z]);
  };
}
