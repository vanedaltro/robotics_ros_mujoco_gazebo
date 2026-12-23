import { br, limitar } from '../palco.js';
import { montarAviao } from './_comum.js';

export const descricao = 'Um avião leve desce sobre a pista, levanta o nariz nos últimos seis metros, toca e freia. Você pode tirar esse arredondamento e comparar as pancadas.';
export const dica = 'É o fim da missão do capítulo, a partir de 12 m de altura. Pouse dos dois jeitos: a energia da pancada cresce com o quadrado da descida.';
export const opcoes = { camera: [-24, -34, 13], alvo: [3, 0, 5] };

const G = 9.81, RHO = 1.225, MASSA = 1000, AREA = 16.2, PISTA = 40;
const TROCAS = { corrida: (e) => e.V > 29 && 'rotação', 'rotação': (e) => e.H > 10 && 'subida', subida: (e) => e.t > 45 && 'aproximação',
  'aproximação': (e) => e.H < 6 && 'arredondamento', arredondamento: (e) => e.H <= 0 && 'frenagem', frenagem: () => false };

export const partida = () => ({ V: 0.1, traj: 0, H: 0, x: 0, nariz: 0, fase: 'corrida', t: 0, sobe: 0 });
/** Um passo do avião-ponto do capítulo. Devolve o nome da fase quando ela troca. */
export function passo(e, arredonda, h = 0.01) {
  const nova = TROCAS[e.fase](e); if (nova) e.fase = nova;
  let alvo = 0, motor = 1, freio = 0.02;
  if (e.fase === 'rotação') alvo = 0.135;
  if (e.fase === 'subida') alvo = limitar(0.055 + 0.02 * (2 - e.sobe), 0.02, 0.12);
  if (e.fase === 'aproximação') { alvo = limitar(0.025 + 0.025 * (-1.65 - e.sobe), -0.06, 0.1); motor = limitar(0.28 + 0.09 * (34 - e.V), 0, 1); }
  if (e.fase === 'arredondamento') { alvo = arredonda ? limitar(0.082 + 0.025 * (-0.45 - e.sobe), 0.02, 0.13) : 0; motor = 0; }
  if (e.fase === 'frenagem') { motor = 0; freio = 0.25; }
  const chao = e.H <= 0; e.nariz += (h * (alvo - e.nariz)) / 0.6;
  const cl = 0.3 + 5 * (e.nariz - e.traj), q = 0.5 * RHO * e.V ** 2 * AREA, N = chao ? Math.max(0, MASSA * G - q * cl) : 0;
  e.V = Math.max(0.1, e.V + h * ((2200 * motor - q * (0.03 + 0.055 * cl * cl) - freio * N) / MASSA - G * Math.sin(e.traj)));
  e.traj += (h * ((q * cl + N) / MASSA - G * Math.cos(e.traj))) / e.V; if (chao) e.traj = Math.max(e.traj, 0);
  e.sobe = e.V * Math.sin(e.traj); e.H = Math.max(0, e.H + h * e.sobe); e.x += h * e.V * Math.cos(e.traj); e.t += h;
  return nova;
}

export default function (p) {
  const { COR } = p, RODA = 1.3;
  const aviao = montarAviao(p); aviao.grupo.scale.setScalar(5.5);
  [[0.35, 0], [-0.05, 0.2], [-0.05, -0.2]].forEach(([x, y]) => { const r = p.roda(0.055, 0.04, COR.apagado); r.position.set(x, y, -0.18); aviao.grupo.add(r); const h = p.caixote(0.015, 0.015, 0.16, COR.apagado); h.position.set(x, y, -0.1); aviao.grupo.add(h); });
  p.caixote(400, 16, 0.04, COR.chao).position.z = -0.05;
  const faixas = Array.from({ length: 9 }, () => { const f = p.caixote(14, 0.7, 0.04, COR.claro); return f; });
  const seis = p.linha([[-60, 6, 6], [60, 6, 6]], COR.laranja, 1.5), nome = p.rotulo('6 m: arredonde', [-7, 6, 7.4], COR.laranja);
  const descida = p.seta([0, 0, 0], [0, 0, -1], COR.vermelho, 0.16);
  let arredonda = true, e; const toque = {};
  const chave = p.botao('Pousar sem arredondar', () => { arredonda = !arredonda; p.recomecar(); }, { destaque: true });
  const fase = p.leitura('Fase'), vertical = p.leitura('Vertical'), batida = p.leitura('Toque com e sem');
  p.inicio(() => {
    chave.textContent = arredonda ? 'Pousar sem arredondar' : 'Pousar arredondando'; e = partida();
    while (e.fase !== 'aproximação' || e.H > 12) passo(e, arredonda); // decola, sobe e volta sem mostrar
  });
  p.fisica(0.01, (h) => {
    if (e.fase === 'frenagem' && e.V < 0.2) return;
    const antes = e.sobe; if (passo(e, arredonda, h) === 'frenagem') toque[arredonda] = antes;
  });
  p.quadro((_, dt) => {
    aviao.grupo.position.set(0, 0, e.H + RODA); aviao.grupo.rotation.y = -e.nariz; aviao.helice.rotation.x += (e.fase === 'aproximação' ? 25 : 6) * dt;
    faixas.forEach((f, i) => { f.position.x = (i - 4) * PISTA - (e.x % PISTA); });
    descida.mover([9, 0, e.H + RODA + 1], [9, 0, e.H + RODA + 1 + 1.6 * e.sobe]);
    seis.visible = nome.visible = e.fase !== 'frenagem';
    fase(e.fase === 'frenagem' && e.V < 0.2 ? 'parado' : e.fase === 'arredondamento' && !arredonda ? 'nariz reto' : e.fase); vertical(`${br(e.sobe, 2)} m/s`);
    batida([true, false].map((k) => (toque[k] === undefined ? '?' : br(toque[k], 2))).join(' e ') + ' m/s');
  });
}
