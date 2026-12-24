import { br } from '../palco.js';
import { rampa, rad } from './_comum.js';

export const descricao = 'Um bloco sem atrito, um disco e um aro, todos de 1 quilo, largam juntos de uma rampa de 2 metros. O disco e o aro rolam, ou escorregam quando o piso é liso demais.';
export const dica = 'Com piso firme, o disco ganha do aro. Baixe o atrito para 0,15: os dois escorregam (vermelho) e chegam empatados. Com zero, viram blocos e nem giram.';
export const opcoes = { camera: [2.9, -2.5, 1.9], alvo: [0.1, 0, 0.5], proporcao: 1.3 };

const G = 9.81, R = 0.1, PISTA = 2, LENTO = 0.3; // m/s², m, m, ritmo da câmera lenta

export default function (p) {
  const { THREE, COR } = p;
  p.piso(6, 24);
  const plano = rampa(p, 2.35, 1.5, [1.1, 0, 0.03]);
  for (const s of [-0.1, -PISTA - 0.1]) { const l = p.linha([[s, -0.7, 0.004], [s, 0.7, 0.004]], COR.claro, 2.5); plano.add(l); }
  const risca = (g, larg) => { const r = p.caixote(R * 1.6, larg, 0.018, COR.claro); g.add(r); };
  const corpo = (y, cor, k, nome, formas) => { const g = new THREE.Group(); g.position.set(0, y, R); g.add(...formas); plano.add(g); const n = p.rotulo(nome, [0, y, 0.38], cor); plano.add(n); return { g, n, cor, k, formas }; };
  const bloco = corpo(-0.45, COR.apagado, 0, 'bloco', [p.caixote(0.2, 0.2, 0.2, COR.apagado)]);
  const disco = corpo(0, COR.turquesa, 0.5, 'disco', [p.roda(R, 0.1, COR.turquesa)]); risca(disco.g, 0.104);
  const aro = corpo(0.45, COR.laranja, 1, 'aro', [p.malha(new THREE.TorusGeometry(R - 0.012, 0.012, 12, 48).rotateX(Math.PI / 2), COR.laranja)]); risca(aro.g, 0.012);

  let t;
  const largar = () => { t = 0; };
  const alfa = p.faixa('Inclinação', { min: 10, max: 40, passo: 1, valor: 30, unidade: '°', aoMudar: largar }), mu = p.faixa('Atrito do piso μ', { min: 0, max: 0.8, passo: 0.05, valor: 0.5, aoMudar: largar });
  p.botao('Largar de novo', largar, { destaque: true });
  const lerB = p.leitura('Bloco'), lerD = p.leitura('Disco'), lerA = p.leitura('Aro');
  p.inicio(largar);

  p.quadro((_, dt) => {
    t += dt * LENTO;
    const a = rad(alfa.valor), g = G * Math.sin(a), n = G * Math.cos(a), agora = Math.max(0, t - 0.15);
    plano.rotation.y = a;
    for (const [q, ler] of [[bloco, lerB], [disco, lerD], [aro, lerA]]) {
      // k = I/mr². Rolar pede atrito f/m = g·k/(1+k); se o piso não dá, escorrega. O bloco corre sem atrito.
      const rola = q.k > 0 && (g * q.k) / (1 + q.k) <= mu.valor * n, desliza = q.k > 0 && !rola;
      const ac = rola ? g / (1 + q.k) : q.k ? g - mu.valor * n : g, giro = rola ? ac / R : q.k ? (mu.valor * n) / (q.k * R) : 0;
      const chega = Math.sqrt((2 * PISTA) / ac), u = Math.min(agora, chega);
      q.g.position.x = -PISTA - 0.1 - R + (ac * u * u) / 2; q.g.rotation.y = (giro * u * u) / 2; q.n.position.x = q.g.position.x;
      q.formas[0].material.color.set(desliza ? COR.vermelho : q.cor);
      ler(`${br(chega, 2)} s${desliza ? ', escorrega' : rola ? ', rola' : ''}`);
    }
    if (t > Math.sqrt((4 * PISTA) / (G * Math.sin(a))) + 0.9) t = 0;
  });
}
