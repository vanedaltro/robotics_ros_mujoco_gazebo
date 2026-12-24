import { br } from '../palco.js';

export const descricao = 'Dois rotores com a mesma massa e o mesmo torque. No turquesa, os pesos ficam a 10 centímetros do eixo; no laranja, na distância que o leitor escolher.';
export const dica = 'Dobre a distância do laranja: a massa é a mesma, e ele fica quatro vezes mais teimoso para começar a girar. É o quadrado da distância trabalhando.';
export const opcoes = { camera: [0, -0.95, 0.75], alvo: [0, 0, 0.08], proporcao: 1.7 };

const M = 1, FIXO = 0.1, DURA = 2; // kg por peso, m, s

export default function (p) {
  const { THREE, COR } = p;
  p.piso(2.4, 24);
  const rotor = (x, cor, nome) => {
    const g = p.adicionar(new THREE.Group()); g.position.set(x, 0, 0.14);
    const eixo = p.caixote(0.012, 0.012, 0.16, COR.apagado); eixo.position.set(x, 0, 0.08);
    const haste = p.caixote(1, 0.012, 0.012, COR.claro), pesos = [1, -1].map((s) => [s, p.caixote(0.05, 0.05, 0.05, cor)]);
    g.add(haste, ...pesos.map((q) => q[1])); p.rotulo(nome, [x, -0.3, 0], cor);
    return { g, por: (r) => { haste.scale.x = 2 * r; for (const [s, b] of pesos) b.position.x = s * r; } };
  };
  const A = rotor(-0.27, COR.turquesa, 'pesos a 10 cm'), B = rotor(0.27, COR.laranja, 'você escolhe'); A.por(FIXO);
  let t;
  const zerar = () => { t = 0; };
  const r = p.faixa('Distância dos pesos laranja', { min: 5, max: 20, passo: 1, valor: 20, unidade: 'cm', aoMudar: zerar });
  const tau = p.faixa('Torque nos dois', { min: 0.05, max: 0.2, passo: 0.05, valor: 0.1, unidade: 'N·m', aoMudar: zerar });
  const lerI = p.leitura('Inércia: turquesa e laranja'), lerA = p.leitura('Aceleração'), lerV = p.leitura('Voltas em 2 s');
  p.inicio(zerar);
  p.quadro((_, dt) => {
    t += dt; if (t > DURA + 1.2) t = 0;
    const T = Math.min(t, DURA), Ia = 2 * M * FIXO ** 2, Ib = 2 * M * (r.valor / 100) ** 2, a = tau.valor / Ia, b = tau.valor / Ib;
    B.por(r.valor / 100); A.g.rotation.z = (a * T * T) / 2; B.g.rotation.z = (b * T * T) / 2;
    const voltas = (q) => br((q * DURA ** 2) / 4 / Math.PI, 2);
    lerI(`${br(Ia, 3)} e ${br(Ib, 3)} kg·m²`); lerA(`${br(a, 1)} e ${br(b, 1)} rad/s²`); lerV(`${voltas(a)} e ${voltas(b)}`);
  });
}
