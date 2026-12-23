import { br } from '../palco.js';
import { rampa, rad, graus } from './_comum.js';

export const descricao = 'Um robô visto de frente em uma rampa lateral. A vertical do centro de massa mostra se ele ainda está apoiado, tomba ou escorrega.';
export const dica = 'A linha que desce do centro de massa precisa cair entre as rodas. Baixe o centro de massa e veja quem ganha: o tombo ou o escorregão.';
export const opcoes = { proporcao: 1.1, camera: [0.25, -2, 0.75], alvo: [0, 0, 0.32] };

const G = 9.81, C = 0.1, PE = [0.55, 0, 0.03]; // C é a meia largura da base, em metros
const PARTIDA = -0.62, CHEGADA = -0.14;

export default function (p) {
  const { THREE, COR } = p;
  p.piso(3.6, 36);
  const plano = rampa(p, 1.2, 0.4, PE);
  const pivo = new THREE.Group(), robo = new THREE.Group(); // o tombo gira em torno da roda de baixo
  plano.add(pivo); pivo.add(robo); robo.position.x = -C;
  for (const x of [-C, C]) { const roda = p.roda(0.04, 0.03, COR.claro); roda.rotation.z = Math.PI / 2; roda.position.set(x, -0.08, 0.04); robo.add(roda); const tras = roda.clone(); tras.position.y = 0.08; robo.add(tras); }
  const corpo = p.caixote(2 * C - 0.04, 0.2, 1, COR.turquesa); robo.add(corpo);
  const cm = p.bola(0.022, COR.laranja);
  const prumo = p.linha([], COR.laranja, 3), nome = p.rotulo('centro de massa', [0, 0, 0], COR.laranja);
  nome.center.set(0, 0.5);
  const base = p.linha([], COR.amarelo, 5);

  let s, v, phi, w;
  const zerar = () => { s = PARTIDA; v = phi = w = 0; };
  const voltar = { aoMudar: () => { if (phi || s > PARTIDA) zerar(); } };
  const alfa = p.faixa('Inclinação α', { min: 0, max: 45, passo: 0.5, valor: 15, unidade: '°', ...voltar });
  const alto = p.faixa('Altura do centro de massa', { min: 10, max: 35, passo: 1, valor: 25, unidade: 'cm', ...voltar });
  const mu = p.faixa('Atrito μ', { min: 0.1, max: 1, passo: 0.05, valor: 0.5, ...voltar });
  const lerT = p.leitura('Tomba em'), lerE = p.leitura('Escorrega em'), lerS = p.leitura('Agora');
  p.inicio(zerar);

  const caso = () => {
    const a = rad(alfa.valor), h = alto.valor / 100, tombo = Math.atan(C / h), solta = Math.atan(mu.valor);
    // Na rampa que sobe devagar, o menor ângulo chega primeiro e decide.
    const o = a <= Math.min(tombo, solta) ? 'parado' : tombo < solta ? 'tomba' : 'escorrega';
    return { a, h, tombo, solta, o };
  };
  p.fisica(0.001, (dt) => {
    const { a, h, tombo, o } = caso();
    if (o === 'tomba' && phi < Math.PI / 2) {
      // Caixa uniforme girando em torno da quina: I = 4/3 m d².
      w += ((3 * G) / (4 * Math.hypot(C, h))) * Math.sin(a + phi - tombo) * dt;
      phi = Math.min(Math.PI / 2, phi + w * dt);
    } else if (o === 'escorrega' && s < CHEGADA) {
      v += G * (Math.sin(a) - mu.valor * Math.cos(a)) * dt;
      s = Math.min(CHEGADA, s + v * dt);
    }
  });
  p.quadro(() => {
    const { a, h, tombo, solta, o } = caso();
    plano.rotation.y = a; pivo.position.x = s + C; pivo.rotation.y = phi;
    corpo.scale.z = 2 * h - 0.05; corpo.position.z = h + 0.025;
    corpo.material.color.set(o === 'tomba' ? COR.vermelho : COR.turquesa);
    const naCena = (x, z, y = -0.13) => new THREE.Vector3(PE[0] + x * Math.cos(a) + z * Math.sin(a), y, PE[2] - x * Math.sin(a) + z * Math.cos(a));
    const quina = s + C, centro = naCena(quina - C * Math.cos(phi) + h * Math.sin(phi), C * Math.sin(phi) + h * Math.cos(phi));
    cm.position.copy(centro); nome.position.set(centro.x + 0.14, centro.y, centro.z);
    const chao = PE[2] - (centro.x - PE[0]) * Math.tan(a);
    prumo.pontos([centro, [centro.x, centro.y, Math.max(0, chao)]]);
    base.pontos([naCena(s - C, 0.004), naCena(s + C, 0.004)]); base.visible = o !== 'tomba';
    lerT(`${br(graus(tombo), 1)}°`); lerE(`${br(graus(solta), 1)}°`);
    lerS({ parado: 'firme', tomba: phi < Math.PI / 2 ? 'tombando' : 'tombou', escorrega: s < CHEGADA ? 'escorregando' : 'escorregou' }[o]);
  });
}
