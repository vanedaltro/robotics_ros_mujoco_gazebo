import { br } from '../palco.js';
import { rampa, rad, graus } from './_comum.js';

export const descricao = 'Um bloco de 1 kg em uma rampa que você inclina. Um cone transparente mostra até onde a força do piso pode se inclinar antes de o bloco escorregar.';
export const dica = 'O cone é o que o atrito aguenta. Enquanto a força do piso (turquesa) consegue ficar na vertical, dentro dele, ela segura o peso. Passou da borda, a caixa solta de uma vez.';
export const opcoes = { proporcao: 1.15, camera: [1.2, -6.1, 2.6], alvo: [0.1, 0, 1.12] };

const G = 9.81, ESCALA = 0.11, LADO = 0.5; // m/s², m de seta por N, m
const CINETICO = 0.7; // μk/μs, a mesma proporção da figura do capítulo (5 N cai para 3,5 N)
const TOPO = -2.1, PE = -0.35;

export default function (p) {
  const { THREE, COR } = p;
  p.piso(9, 18);
  const plano = rampa(p, 3, 1.1, [1.5, 0, 0.05]);
  const bloco = new THREE.Group(); plano.add(bloco);
  const caixa = p.caixote(LADO, LADO, LADO, COR.claro); caixa.position.z = LADO / 2; bloco.add(caixa);
  const cone = p.malha(new THREE.ConeGeometry(1, 1, 48, 1, true), COR.turquesa, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  cone.rotation.x = -Math.PI / 2; bloco.add(cone); // bico para baixo, no contato
  const peso = p.seta([0, 0, 0], [0, 0, -1], COR.laranja, 0.03), nomeP = p.rotulo('peso', [0, 0, 0], COR.laranja);
  const piso = p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.03), nomeR = p.rotulo('força do piso', [0, 0, 0], COR.turquesa);

  let s, v;
  const zerar = () => { s = TOPO; v = 0; };
  const voltar = { aoMudar: () => { if (s >= PE) zerar(); } };
  const alfa = p.faixa('Inclinação α', { min: 0, max: 45, passo: 0.5, valor: 20, unidade: '°', ...voltar });
  const mu = p.faixa('Atrito estático μ', { min: 0.1, max: 1, passo: 0.05, valor: 0.5, ...voltar });
  const lerPedido = p.leitura('Pedido: mg sen α'), lerLimite = p.leitura('Limite: μ mg cos α'), lerCaso = p.leitura('Escorrega acima de');
  p.inicio(zerar);

  const forcas = () => {
    const a = rad(alfa.valor), pedido = G * Math.sin(a), normal = G * Math.cos(a), limite = mu.valor * normal;
    const parado = v === 0 && pedido <= limite;
    return { a, pedido, normal, limite, parado, atrito: parado ? pedido : CINETICO * limite };
  };
  p.fisica(0.002, (h) => {
    const { pedido, atrito, parado } = forcas();
    if (parado || s >= PE) { v = 0; return; }
    v = Math.max(0, v + (pedido - atrito) * h);
    s = Math.min(PE, s + v * h);
  });
  p.quadro(() => {
    const f = forcas(), fim = s >= PE;
    plano.rotation.y = f.a; bloco.position.x = s;
    caixa.material.color.set(f.parado || fim ? COR.claro : COR.vermelho);
    const raio = Math.min(mu.valor, 1) * 1.15;
    cone.scale.set(raio, 1.15, raio); cone.position.z = 1.15 / 2;
    // Do desenho da rampa para a cena: x ao longo da descida, z para fora da rampa.
    const naCena = (x, z) => [1.5 + x * Math.cos(f.a) + z * Math.sin(f.a), -0.3, 0.05 - x * Math.sin(f.a) + z * Math.cos(f.a)];
    const centro = naCena(s, LADO / 2), pe = naCena(s, 0);
    peso.mover(centro, [centro[0], centro[1], centro[2] - G * ESCALA]);
    nomeP.position.set(centro[0] + 0.32, -0.3, centro[2] - G * ESCALA * 0.85);
    const ponta = naCena(s - f.atrito * ESCALA, f.normal * ESCALA);
    piso.mover(pe, ponta); nomeR.position.set(ponta[0], -0.3, ponta[2] + 0.17);
    lerPedido(`${br(f.pedido, 2)} N`); lerLimite(`${br(f.limite, 2)} N`);
    lerCaso(`${br(graus(Math.atan(mu.valor)), 1)}°`);
  });
}
