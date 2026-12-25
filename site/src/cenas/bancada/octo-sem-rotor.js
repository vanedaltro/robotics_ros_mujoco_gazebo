import { br } from '../palco.js';

export const descricao = 'Um drone de oito rotores com um ou dois parados, em vermelho. A coluna sobre cada rotor é a força dele. O corpo aparece como estaria um quarto de segundo depois.';
export const dica = 'Comece sem fazer nada, depois divida o peso por igual: o peso fecha e o tombo piora. Redistribua. Por fim, pare um segundo rotor e veja quando não tem mais jeito.';
export const opcoes = { camera: [-0.75, -1.0, 1.1], alvo: [0, 0, 0.12], proporcao: 1.35 };
export const estatica = true;

const BRACO = 0.32, GUINADA = 0.035, PESO = 2 * 9.81, TETO = 6, INERCIA = 0.14, DEPOIS = 0.25, ESCALA = [1, 0.1, 0.1, 0.05];
const colunas = Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return [1, BRACO * Math.sin(a), -BRACO * Math.cos(a), GUINADA * (i % 2 ? -1 : 1)]; });
export const obter = (f) => [0, 1, 2, 3].map((l) => f.reduce((s, v, i) => s + v * colunas[i][l], 0));
/** Força de cada rotor para pairar com os `parados` fora: gradiente acelerado, com as saídas divididas pela tolerância. */
export function redistribuir(parados, teto = TETO, voltas = 6000) {
  const vivo = colunas.map((_, i) => !parados.includes(i)), A = colunas.map((c) => c.map((v, l) => v / ESCALA[l])), passo = 1 / A.flat().reduce((s, v) => s + v * v, 0); let f = Array(8).fill(0), z = f, t = 1;
  for (let k = 0; k < voltas; k++) {
    const r = [0, 1, 2, 3].map((l) => z.reduce((s, v, i) => s + v * A[i][l], 0) - (l ? 0 : PESO)), novo = z.map((v, i) => (vivo[i] ? Math.min(teto, Math.max(teto === Infinity ? -Infinity : 0, v - passo * r.reduce((s, e, l) => s + e * A[i][l], 0))) : 0)), t2 = (1 + Math.sqrt(1 + 4 * t * t)) / 2;
    z = novo.map((v, i) => v + ((t - 1) / t2) * (v - f[i])); f = novo; t = t2;
  }
  return f;
}

export default function (p) {
  const { COR, THREE } = p, corpo = p.adicionar(new THREE.Group()), prato = p.malha(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 32), COR.claro); prato.rotation.x = Math.PI / 2; corpo.add(prato);
  const chao = p.piso(3, 12); chao.position.z = -0.35;
  const rotores = colunas.map((_, i) => {
    const a = (i * Math.PI) / 4, [x, y] = [BRACO * Math.cos(a), BRACO * Math.sin(a)], haste = p.caixote(BRACO, 0.02, 0.018, i ? COR.risco : COR.amarelo), disco = p.malha(new THREE.CircleGeometry(0.105, 32), COR.claro, { transparent: true, opacity: 0.35, side: THREE.DoubleSide }), barra = p.caixote(0.045, 0.045, 1, COR.turquesa), nome = p.rotulo('', [0, 0, 0]);
    haste.position.set(x / 2, y / 2, 0); haste.rotation.z = a; disco.position.set(x, y, 0.03); corpo.add(haste, disco, barra, nome); return { x, y, disco, barra, nome };
  });
  const segundo = p.escolha('Segundo rotor parado', [['0', 'nenhum'], ['1', 'o vizinho'], ['2', 'a 90°'], ['3', 'a 135°'], ['4', 'o do lado oposto']], { aoMudar: mostrar }), modo = p.escolha('O que fazer', [['nada', 'nada'], ['igual', 'dividir o peso por igual'], ['certo', 'redistribuir, de 0 a 6 N']], { aoMudar: mostrar });
  const lt = p.leitura('Empuxo'), lm = p.leitura('Torque que inclina'), lg = p.leitura('Torque de guinada'), ls = p.leitura('Resultado');
  function mostrar() {
    const parados = segundo.valor === '0' ? [0] : [0, Number(segundo.valor)], f = modo.valor === 'certo' ? redistribuir(parados) : colunas.map((_, i) => (parados.includes(i) ? 0 : PESO / (modo.valor === 'igual' ? 8 - parados.length : 8))), [T, mx, my, mz] = obter(f), m = Math.hypot(mx, my), giro = 0.5 * (m / INERCIA) * DEPOIS ** 2;
    corpo.quaternion.setFromAxisAngle(new THREE.Vector3(mx, my, 0).normalize(), m > 1e-3 ? giro : 0);
    rotores.forEach(({ x, y, disco, barra, nome }, i) => { const fora = parados.includes(i), h = Math.max(0.002, 0.07 * f[i]); disco.material.color.set(fora ? COR.vermelho : COR.claro); disco.material.opacity = fora ? 0.8 : 0.35; barra.visible = !fora; barra.scale.z = h; barra.position.set(x, y, 0.04 + h / 2); barra.material.color.set(f[i] > TETO - 0.01 ? COR.laranja : COR.turquesa); nome.texto(fora ? 'parado' : `${br(f[i], 1)} N`); nome.position.set(x, y, 0.1 + h); });
    const paira = Math.hypot(T - PESO, mx, my, mz) < 2e-3; lt(`${br(T, 1)} N`); lm(`${br(m, 2)} N·m`); lg(`${br(mz, 2)} N·m`); ls(paira ? 'paira' : m > 0.01 ? 'tomba' : Math.abs(T - PESO) > 0.01 ? 'perde altura' : 'gira sozinho'); p.desenhar();
  }
  mostrar();
}
