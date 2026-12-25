import { br, limitar } from '../palco.js';

export const descricao = 'Um carro visto de cima numa pista circular de 32 metros de raio. No centro, o círculo de atrito do eixo de trás: a seta mostra quanto dele vai para a curva e quanto vai para o motor.';
export const dica = 'No molhado e com o pedido livre, troque a prioridade para o motor: a traseira escapa em uns 5 segundos. Depois limite o pedido e veja o problema sumir.';
export const opcoes = { camera: [0, -2.7, 5.6], alvo: [0, -0.05, 0], proporcao: 1.25 };

const G = 9.81, M = 1200, IZ = 1800, A = 1.1, B = 1.4, R = 32, NF = (M * G * B) / (A + B), NT = (M * G * A) / (A + B), H = 0.002, E = 1.9 / R;

/** O carro do capítulo, com a escolha de quem usa o atrito primeiro. */
export function criarCarro({ atrito = 0.72, limitado = true, curvaPrimeiro = true } = {}) {
  const c = { t: 0, s: 0, erro: 0.5, rumo: 0, u: 8, v: 0, r: 0, volante: 0, lat: 0, vel: 0, tras: 0, tracao: 0, teto: atrito * NT }, sobra = (F) => Math.sqrt(Math.max(0, c.teto ** 2 - F * F));
  c.passo = () => {
    let pedido = 8 + 5 * Math.sin((Math.PI * c.t) / 16) ** 2; if (limitado) pedido = Math.min(pedido, Math.sqrt(0.62 * atrito * G * R));
    const alvo = limitar(Math.atan((A + B) / R) - 0.055 * c.lat - 0.18 * c.erro - 1.25 * c.rumo - 0.1 * (c.r - c.u / R), -0.4, 0.4), frente = limitar(60000 * (c.volante - Math.atan2(c.v + A * c.r, c.u)), -atrito * NF, atrito * NF);
    const falta = pedido - c.u, quer = M * (1.8 * falta + 0.8 * c.vel) + frente * Math.sin(c.volante) + 0.4 * c.u ** 2; let tras = -65000 * Math.atan2(c.v - B * c.r, c.u), tracao;
    if (curvaPrimeiro) { tras = limitar(tras, -c.teto, c.teto); tracao = limitar(quer, -sobra(tras), sobra(tras)); } else { tracao = limitar(quer, -c.teto, c.teto); tras = limitar(tras, -sobra(tracao), sobra(tracao)); }
    const avanco = (c.u * Math.cos(c.rumo) - c.v * Math.sin(c.rumo)) / (1 - c.erro / R), du = (tracao - frente * Math.sin(c.volante) - 0.4 * c.u ** 2) / M + c.r * c.v, dv = (frente * Math.cos(c.volante) + tras) / M - c.u * c.r, dr = (A * frente * Math.cos(c.volante) - B * tras) / IZ, de = c.u * Math.sin(c.rumo) + c.v * Math.cos(c.rumo);
    c.lat += H * c.erro; c.vel += H * (falta + (tracao - quer) / (0.8 * M)); c.s += H * avanco; c.erro += H * de; c.rumo += H * (c.r - avanco / R); c.volante += H * limitar((alvo - c.volante) / 0.12, -0.8, 0.8); c.u += H * du; c.v += H * dv; c.r += H * dr; c.t += H;
    Object.assign(c, { tras, tracao, pedido });
  };
  return c;
}

export default function (p) {
  const { COR } = p, { THREE } = p;
  const arco = (raio, z = 0) => Array.from({ length: 97 }, (_, i) => [raio * Math.cos((i * Math.PI) / 48), raio * Math.sin((i * Math.PI) / 48), z]);
  const asfalto = p.malha(new THREE.RingGeometry(1.9 - 0.21, 1.9 + 0.21, 96), 0x22323a, { side: THREE.DoubleSide }); asfalto.position.z = -0.02;
  p.linha(arco(1.9), COR.apagado, 2, { tracejada: true });
  // Círculo de atrito, no meio da pista.
  const teto = p.linha([], COR.claro, 3), seta = p.seta([0, 0, 0], [0, 0.1, 0], COR.laranja, 0.025); p.linha([[-1.25, 0, 0], [1.25, 0, 0]], COR.risco, 1); p.linha([[0, -1.25, 0], [0, 1.25, 0]], COR.risco, 1);
  p.rotulo('motor', [0, 1.38, 0], COR.apagado); p.rotulo('curva', [-1.46, 0, 0], COR.apagado); const nome = p.rotulo('limite de atrito', [0, -1.15, 0], COR.claro);
  const carro = new THREE.Group(), lataria = p.caixote(0.36, 0.18, 0.08, COR.turquesa), teto2 = p.caixote(0.17, 0.15, 0.07, COR.claro); lataria.position.z = 0.07; teto2.position.set(-0.02, 0, 0.14); carro.add(lataria, teto2);
  const pneus = [[0.11, 0.09], [0.11, -0.09], [-0.12, 0.09], [-0.12, -0.09]].map(([x, y]) => { const r = p.caixote(0.09, 0.035, 0.08, COR.risco); r.position.set(x, y, 0.04); carro.add(r); return r; }); p.adicionar(carro);
  const rastro = p.linha([], COR.laranja, 3);
  const piso = p.escolha('Piso', [['0.3', 'Molhado, μ = 0,30'], ['0.45', 'Úmido, μ = 0,45'], ['0.72', 'Seco, μ = 0,72']], { aoMudar: () => p.recomecar() });
  const pedido = p.escolha('Velocidade pedida', [['livre', 'Livre, até 13 m/s'], ['limite', 'Limitada pelo piso']], { aoMudar: () => p.recomecar() });
  const quem = p.escolha('O atrito vai primeiro para', [['curva', 'A curva'], ['motor', 'O motor']], { aoMudar: () => p.recomecar() });
  const lv = p.leitura('Velocidade'), ld = p.leitura('Fora da linha'), lu = p.leitura('Atrito usado atrás');
  let c, pontos, espera;
  p.inicio(() => { c = criarCarro({ atrito: Number(piso.valor), limitado: pedido.valor === 'limite', curvaPrimeiro: quem.valor === 'curva' }); c.passo(); pontos = []; espera = 0; });
  const onde = () => { const a = c.s / R - Math.PI / 2, d = (R - c.erro) * E; return [d * Math.cos(a), d * Math.sin(a), a + Math.PI / 2 + c.rumo]; };
  p.fisica(H, (h) => {
    if (c.t > 16 || Math.abs(c.erro) > 7) { espera += h; if (espera > 2) p.recomecar(); return; }
    c.passo(); if (Math.round(c.t / H) % 25 === 0) { const [x, y] = onde(); pontos.push([x, y, 0.01]); }
  });
  p.quadro(() => {
    const [x, y, a] = onde(), k = 1.2 / (0.72 * NT), raio = c.teto * k;
    carro.position.set(x, y, 0); carro.rotation.z = a; pneus.slice(0, 2).forEach((r) => { r.rotation.z = c.volante; }); rastro.pontos(pontos);
    teto.pontos(arco(raio)); nome.position.set(0, -raio - 0.13, 0); seta.mover([0, 0, 0.02], [-c.tras * k, c.tracao * k, 0.02]);
    lv(`${br(Math.hypot(c.u, c.v), 1)} m/s`); ld(Math.abs(c.erro) > 7 ? 'saiu da pista' : `${br(c.erro, 2)} m`); lu(`${br((100 * Math.hypot(c.tras, c.tracao)) / c.teto, 0)}%`);
  });
}
