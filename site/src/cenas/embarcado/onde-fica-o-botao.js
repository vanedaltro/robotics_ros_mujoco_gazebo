import { br } from '../palco.js';

export const descricao = 'Um robô de duas rodas anda para a beirada de uma mesa. Atrás dele, um esquema mostra bateria, placa, ponte e motores, com o botão vermelho em um dos três lugares possíveis.';
export const dica = 'Trave o programa e aperte o botão antes da beirada. Só um dos três lugares salva o robô.';
export const opcoes = { camera: [0.78, -2.05, 0.95], alvo: [0.78, 0, 0.2], proporcao: 1.55 };

const BEIRA = 1.75, V = 0.25, FREIO = 0.6; // m, m/s, m/s² com a ponte solta: 18 rad/s² em rodas de 32,5 mm
const MESA = 0.35;

export default function (p) {
  const { COR, THREE } = p;
  const chao = p.piso(8, 32); chao.position.set(0.75, 0, -MESA);
  const mesa = p.caixote(2.25, 0.7, 0.03, COR.risco); mesa.position.set(BEIRA - 1.125, 0, -0.015);
  const robo = p.adicionar(new THREE.Group());
  const base = p.caixote(0.2, 0.12, 0.025, COR.turquesa); base.position.set(0.02, 0, 0.055);
  const placa = p.caixote(0.06, 0.035, 0.015, COR.azul); placa.position.set(0.05, 0, 0.076);
  const rodas = [-0.075, 0.075].map((y) => { const r = p.roda(0.0325, 0.022, COR.claro), m = p.caixote(0.055, 0.024, 0.008, COR.laranja); r.add(m); r.position.set(-0.03, y, 0.0325); return r; });
  const rodizio = p.bola(0.015, COR.apagado); rodizio.position.set(0.09, 0, 0.015); robo.add(base, placa, rodizio, ...rodas);
  // Esquema no fundo: uma linha de energia em cima e o sinal da placa embaixo.
  const X = { bateria: -0.1, placa: 0.45, ponte: 1.0, motores: 1.55 }, Z = 0.62, Y = 0.5;
  const caixa = (x, z, nome, cor) => { const c = p.caixote(0.24, 0.03, 0.12, cor); c.position.set(x, Y, z); p.rotulo(nome, [x, Y - 0.03, z + 0.1], COR.claro); return c; };
  caixa(X.bateria, Z, 'bateria', COR.azul); const cx = caixa(X.placa, Z - 0.3, 'placa', COR.turquesa); caixa(X.ponte, Z, 'ponte H', COR.apagado); caixa(X.motores, Z, 'motores', COR.apagado);
  const forca = p.linha([], COR.laranja, 5), depois = p.linha([], COR.laranja, 5), sinal = p.linha([], COR.turquesa, 3), alimenta = p.linha([[X.bateria, Y, Z - 0.06], [X.bateria, Y, Z - 0.3], [X.placa - 0.12, Y, Z - 0.3]], COR.laranja, 3);
  alimenta.visible = true;
  const cogumelo = p.malha(new THREE.SphereGeometry(0.045, 24, 16), COR.vermelho), nome = p.rotulo('', [0, 0, 0], COR.vermelho);
  let apertado, x, v, z, vz, parado;
  const lugar = p.escolha('Onde está o botão', [['fio', 'no fio dos motores'], ['pino', 'em um pino da placa'], ['celular', 'na tela do celular']], { aoMudar: () => p.recomecar() });
  const travado = p.escolha('O programa', [['vivo', 'está funcionando'], ['travado', 'travou']], { aoMudar: () => p.recomecar() });
  p.botao('Apertar o botão', () => { apertado = true; }, { destaque: true });
  const lf = p.leitura('Força nos motores'), lr = p.leitura('Robô');
  p.inicio(() => { apertado = false; x = 0; v = V; z = vz = 0; parado = false; });
  const comForca = () => !(apertado && (lugar.valor === 'fio' || travado.valor === 'vivo'));
  p.fisica(0.002, (h) => {
    if (!comForca()) v = Math.max(0, v - FREIO * h);
    if (x > BEIRA && z > -MESA) { vz -= 9.81 * h; z += vz * h; if (z <= -MESA) { z = -MESA; v = 0; } }
    if (z > -MESA) x += v * h;
    parado = v === 0;
  });
  p.quadro((_, dt) => {
    const caiu = x > BEIRA, corta = apertado && lugar.valor === 'fio';
    robo.position.set(x, 0, z); robo.rotation.y = caiu ? Math.min(0.9, -z * 2.6) : 0;
    rodas.forEach((r) => { r.rotation.y += (v / 0.0325) * dt; });
    const meio = 0.42; // o botão no fio de força
    forca.pontos([[X.bateria + 0.12, Y, Z], [corta ? meio - 0.07 : meio, Y, Z]]); depois.pontos([[corta ? meio + 0.07 : meio, Y, Z], [X.ponte - 0.12, Y, Z], [X.motores - 0.12, Y, Z]]);
    depois.material.color.setHex(comForca() ? COR.laranja : COR.risco); depois.visible = true;
    sinal.pontos([[X.placa + 0.12, Y, Z - 0.3], [X.ponte, Y, Z - 0.3], [X.ponte, Y, Z - 0.06]]); sinal.material.color.setHex(travado.valor === 'travado' ? COR.vermelho : COR.turquesa);
    cx.material.color.setHex(travado.valor === 'travado' ? COR.vermelho : COR.turquesa);
    const onde = { fio: [meio, Y - 0.03, Z], pino: [X.placa - 0.06, Y - 0.05, Z - 0.36], celular: [X.placa + 0.75, Y - 0.05, Z - 0.42] }[lugar.valor];
    cogumelo.position.set(...onde); cogumelo.scale.setScalar(apertado ? 0.75 : 1); nome.position.set(onde[0], onde[1], onde[2] + (lugar.valor === 'fio' ? 0.09 : -0.085)); nome.texto(apertado ? 'apertado' : 'botão');
    lf(comForca() ? 'ligada' : 'cortada'); lr(z <= -MESA ? 'no chão' : caiu ? 'caindo' : parado ? `parou a ${br(100 * (BEIRA - x), 0)} cm da beirada` : `${br(v, 2)} m/s`);
  });
}
