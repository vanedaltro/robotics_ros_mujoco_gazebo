import { br } from '../palco.js';

export const descricao = 'Um motor com um peso fora do centro, preso a uma mesa com uma haste flexível. Na frente, uma fileira de barras mostra o tamanho do tremor em cada frequência, de 0 a 100 Hz.';
export const dica = 'Mude a rotação: a barra laranja anda com o motor, e a turquesa de 60 Hz fica parada. Leve uma até a outra e olhe a haste.';
export const opcoes = { camera: [0.2, -5.4, 2.3], alvo: [0, 0, 0.85], proporcao: 1.55 };

const N = 101, L = 4, FH = 60, ZETA = 0.05, X = (f) => -L / 2 + (L * f) / 100;
const lomba = (f, em) => Math.exp(-(((f - em) / 1.1) ** 2));
/** Força do peso desbalanceado cresce com o quadrado da rotação; a haste responde como massa e mola de 60 Hz. */
const resposta = (f) => { const r = f / FH; return (r * r) / Math.hypot(1 - r * r, 2 * ZETA * r); };

export default function (p) {
  const { COR, THREE } = p; p.piso(12, 24);
  const barras = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(0.036, 0.12, 1), p.material(0xffffff), N)); barras.frustumCulled = false;
  for (let f = 0; f <= 100; f += 20) p.rotulo(f === 100 ? '100 Hz' : `${f}`, [X(f), -1.35, -0.14], COR.apagado);
  const mesa = p.caixote(3.8, 0.9, 0.08, COR.risco); mesa.position.set(0, 0.6, 0.3);
  for (const x of [-1.8, 1.8]) { const pe = p.caixote(0.08, 0.8, 0.28, COR.risco); pe.position.set(x, 0.6, 0.13); }
  const corpo = p.roda(0.22, 0.4, COR.claro); corpo.position.set(-1.2, 0.7, 0.58);
  const disco = p.roda(0.24, 0.07, COR.laranja), peso = p.bola(0.07, COR.claro); disco.position.set(-1.2, 0.42, 0.58); peso.position.set(0.15, -0.03, 0); disco.add(peso);
  const haste = p.linha([], COR.turquesa, 7), massa = p.bola(0.1, COR.turquesa); p.rotulo('haste: 60 Hz', [1.35, 0.6, 1.55], COR.turquesa); p.rotulo('motor', [-1.2, 0.6, 1.0], COR.laranja);
  const M = new THREE.Matrix4(), c = new THREE.Color(), laranja = new THREE.Color(COR.laranja), turquesa = new THREE.Color(COR.turquesa), apagado = new THREE.Color(COR.risco);
  let a = 0;
  const f = p.faixa('Rotação do motor', { min: 20, max: 95, passo: 1, valor: 35, unidade: 'voltas/s', aoMudar: medir });
  const lr = p.leitura('O mesmo em rpm'), lh = p.leitura('Tremor da haste');
  function medir() {
    const doMotor = 0.075 * resposta(f.valor) + 0.12;
    for (let i = 0; i < N; i++) {
      const m = doMotor * lomba(i, f.valor), h = 0.32 * lomba(i, FH), z = 0.015 + m + h;
      M.makeScale(1, 1, z).setPosition(X(i), -1.2, z / 2); barras.setMatrixAt(i, M); barras.setColorAt(i, c.copy(m > 0.03 ? laranja : h > 0.03 ? turquesa : apagado));
    }
    barras.instanceMatrix.needsUpdate = barras.instanceColor.needsUpdate = true;
    lr(`${br(f.valor * 60, 0)}`); lh(`${br(resposta(f.valor), 1)} vezes o desbalanceamento`);
  }
  p.inicio(() => { a = 0; medir(); });
  p.quadro((_, dt) => {
    a += dt * f.valor * 0.16; // câmera lenta: 40 vezes
    disco.rotation.y = a;
    const y = 0.026 * resposta(f.valor) * Math.sin(a - Math.atan2(2 * ZETA * (f.valor / FH), 1 - (f.valor / FH) ** 2));
    haste.pontos(Array.from({ length: 15 }, (_, i) => { const s = i / 14; return [1.35 + y * s * s * (1.5 - 0.5 * s), 0.6, 0.34 + 0.95 * s]; })); massa.position.set(1.35 + y, 0.6, 1.29);
  });
}
