// Motor brushless de um par de polos, visto de cima, e as contas dos capítulos 9.6 e 9.7.

export const G = Math.PI / 180, FASES = [0, 120 * G, 240 * G];
export const P = 7, FLUXO = 0.005, KT = 1.5 * P * FLUXO, BATERIA = 24;
/** Quanto cada fase empurra por ampere, de −1 a 1, com o ímã no ângulo elétrico a. */
export const empurra = (a) => FASES.map((f) => -Math.sin(a - f));
/** Correntes para o ímã em a: em seno ou em seis passos, com pico I. */
export const comutar = (a, I, passos) => empurra(a).map((e) => I * (passos ? (Math.abs(e) > 0.5 ? Math.sign(e) : 0) : e));
/** Torque em N·m das três correntes. */
export const torque = (a, i) => P * FLUXO * empurra(a).reduce((s, e, k) => s + e * i[k], 0);
/** Soma vetorial das três fases, sem o 3/2: o módulo é o pico da corrente. */
export const vetor = (i) => FASES.reduce(([x, y], f, k) => [x + (2 / 3) * i[k] * Math.cos(f), y + (2 / 3) * i[k] * Math.sin(f)], [0, 0]);
export const corFase = (COR) => [COR.turquesa, COR.amarelo, COR.azul];

/** Estator com seis dentes e rotor com um ímã. motor.mostrar(anguloDoIma, [ia, ib, ic] de −1 a 1). */
export function montarMotor(p) {
  const { THREE, COR } = p, cores = corFase(COR), escuro = new THREE.Color(COR.risco), bobinas = [];
  const aro = p.malha(new THREE.RingGeometry(1.32, 1.5, 96), COR.risco, { side: THREE.DoubleSide }); aro.position.z = 0.2;
  const parede = p.malha(new THREE.CylinderGeometry(1.5, 1.5, 0.4, 96, 1, true), COR.risco, { side: THREE.DoubleSide }); parede.rotation.x = Math.PI / 2;
  FASES.forEach((f, k) => [0, 1].forEach((lado) => {
    const g = p.adicionar(new THREE.Group()); g.rotation.z = f + lado * Math.PI;
    const dente = p.caixote(0.5, 0.22, 0.3, COR.risco), sapata = p.caixote(0.08, 0.5, 0.3, COR.risco), fio = p.caixote(0.3, 0.4, 0.38, cores[k]);
    dente.position.x = 1.1; sapata.position.x = 0.86; fio.position.x = 1.1; g.add(dente, sapata, fio); bobinas.push({ k, fio });
    if (!lado) p.rotulo('ABC'[k], [1.72 * Math.cos(f), 1.72 * Math.sin(f), 0.1], cores[k]);
  }));
  const rotor = p.adicionar(new THREE.Group());
  [[0, COR.laranja], [Math.PI, COR.claro]].forEach(([de, cor]) => { const m = p.malha(new THREE.CylinderGeometry(0.72, 0.72, 0.3, 48, 1, false, de, Math.PI), cor); m.rotation.x = Math.PI / 2; rotor.add(m); });
  const eixo = p.roda(0.12, 0.5, COR.risco); eixo.rotation.x = Math.PI / 2; rotor.add(eixo);
  return { mostrar(a, i) { rotor.rotation.z = a; bobinas.forEach(({ k, fio }) => fio.material.color.copy(escuro).lerp(new THREE.Color(cores[k]), 0.12 + 0.88 * Math.min(1, Math.abs(i[k])))); } };
}
