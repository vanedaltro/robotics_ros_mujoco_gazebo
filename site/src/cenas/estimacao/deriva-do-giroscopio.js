import { br } from '../palco.js';
import { montarDrone } from '../voo/_comum.js';
import { criarFiltro, deVetor, girar, inverso, paraVetor, vezes } from './_atitude.js';

export const descricao = 'Um drone gira devagar. As setas turquesa são os eixos dele de verdade, e as laranja são os eixos que o filtro acredita. Um clarão marca cada referência que chega.';
export const dica = 'Viés é o que o giroscópio marca parado. Desligue a referência e veja as setas laranja se soltarem. Ligue de novo: a primeira correção puxa o ângulo e, junto, descobre o viés. O filme corre no dobro da velocidade.';
export const opcoes = { camera: [2.3, -2.9, 1.9], alvo: [0, 0, 0], proporcao: 1.4 };

const GRAUS = 180 / Math.PI, H = 0.01, GIRO = [0.2, -0.1, 0.3], EIXO = [0.857, -0.429, 0.286];

export default function (p) {
  const { THREE, COR } = p, drone = montarDrone(p, 0.5), eixos = [[1.25, 0, 0], [0, 1.25, 0], [0, 0, 1.25]];
  const real = eixos.map(() => p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.022)), crido = eixos.map(() => p.seta([0, 0, 0], [0, 0, 1], COR.laranja, 0.028));
  const clarao = p.malha(new THREE.SphereGeometry(0.75, 24, 16), COR.claro, { transparent: true, opacity: 0, depthWrite: false });
  const vies = p.faixa('Viés', { min: 0, max: 0.1, passo: 0.005, valor: 0.035, unidade: 'rad/s', casas: 3, aoMudar: () => p.recomecar() });
  const espera = p.faixa('Referência a cada', { min: 0.2, max: 5, passo: 0.2, valor: 1, unidade: 's', casas: 1 });
  let ligada = true, filtro, q, t, proxima, brilho;
  const chave = p.botao('Desligar a referência', () => { ligada = !ligada; proxima = t + 0.2; chave.textContent = ligada ? 'Desligar a referência' : 'Ligar a referência'; }, { destaque: true });
  const le = p.leitura('Erro de ângulo'), lv = p.leitura('Viés estimado'), lt = p.leitura('Tempo');
  const ruido = (s) => [0, 0, 0].map(() => s * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()));
  p.inicio(() => { filtro = criarFiltro(); q = [0, 0, 0, 1]; t = 0; proxima = espera.valor; brilho = 0; });
  p.fisica(H / 2, () => {
    const r = ruido(0.002); q = vezes(q, deVetor(GIRO.map((g) => g * H))); filtro.prever(GIRO.map((g, i) => g + vies.valor * EIXO[i] + r[i]), H); t += H;
    if (ligada && t >= proxima) { filtro.corrigir(vezes(q, deVetor(ruido(0.005)))); proxima = t + espera.valor; brilho = 1; }
  });
  p.quadro((_, dt) => {
    drone.grupo.quaternion.set(...q); drone.girar(dt); brilho = Math.max(0, brilho - 4 * dt); clarao.material.opacity = 0.22 * brilho;
    eixos.forEach((e, i) => { real[i].mover([0, 0, 0], girar(q, e)); crido[i].mover([0, 0, 0], girar(filtro.q, e)); });
    le(`${br(Math.hypot(...paraVetor(vezes(inverso(q), filtro.q))) * GRAUS, 1)}°`); lv(`${br(filtro.vies.reduce((s, b, i) => s + b * EIXO[i], 0), 3)} rad/s`); lt(`${br(t, 0)} s`);
  });
}
