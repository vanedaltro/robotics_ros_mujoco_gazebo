import { br } from '../palco.js';
import { ENSAIOS } from './_ensaios-pernas.js';

export const descricao = 'O robô de pernas telescópicas, gravado no MuJoCo, troca de roda de apoio, salta ou passa por dois degraus. As setas são as forças do chão em cada roda, em câmera lenta.';
export const dica = 'Compare as setas antes e depois de cada pouso. Depois escolha a troca com o erro do capítulo: a correção empurra para o lado errado, e o robô começa a sambar.';
export const opcoes = { camera: [1.55, -1, 0.85], alvo: [0, 0, 0.33], proporcao: 1.35 };

const FASES = { troca: ['duas rodas', 'aliviar', 'suspensa', 'retorno', 'duas rodas'], salto: ['duas rodas', 'impulso', 'recolhe', 'no ar', 'pousou'] }, VELOZ = { troca: 0.1, erro: 0.6, salto: 0.08, degraus: 0.7 };
/** Uma linha do ensaio em SI: x, z, rolagem, pitch, forças do chão, extensões das pernas e fase. */
export function linha(nome, t) {
  const { linhas, cada } = ENSAIOS[nome], s = Math.min(linhas.length - 1.001, (1000 * t) / cada), k = Math.floor(s), f = s - k, m = (i, e) => (linhas[k][i] * (1 - f) + linhas[k + 1][i] * f) / e;
  return { x: m(0, 1e4), z: m(1, 1e4), rola: m(2, 1e4), pitch: m(3, 1e4), N: [m(4, 10), m(5, 10)], L: [m(6, 1e4), m(7, 1e4)], fase: linhas[k][8] };
}
const dura = (nome) => ((ENSAIOS[nome].linhas.length - 1) * ENSAIOS[nome].cada) / 1000;

export default function (p) {
  const { COR, THREE } = p;
  const piso = p.piso(5, 50), robo = p.adicionar(new THREE.Group()); piso.position.z = -0.002; robo.rotation.order = 'ZYX';
  robo.add(p.caixote(0.24, 0.64, 0.12, COR.turquesa));
  const lados = [0.25, -0.25].map((y, i) => {
    const cor = [COR.claro, COR.laranja][i], guia = p.caixote(0.045, 0.045, 0.32, COR.apagado), roda = p.roda(0.1, 0.06, cor), raio = p.caixote(0.17, 0.065, 0.02, COR.risco);
    robo.add(guia, roda, raio); return { y, cor, guia, roda, raio, seta: p.seta([0, 0, 0], [0, 0, 0.1], cor, 0.014), nome: p.rotulo('', [0, 0, 0], cor) };
  });
  const degraus = [0, 1].map((i) => { const d = p.caixote(2, 1, 0.015, i ? COR.risco : COR.apagado); d.position.set(1.35 + 0.45 * i, 0, 0.015 * (i + 0.5)); return d; });
  const fase = p.rotulo('', [0, 0, 0.72]);
  const qual = p.escolha('Ensaio', [['troca', 'Troca de apoio'], ['erro', 'Troca, com o erro do capítulo'], ['salto', 'Salto'], ['degraus', 'Dois degraus de 15 mm']], { aoMudar: () => { ritmo.definir(VELOZ[qual.valor]); p.recomecar(); } });
  const ritmo = p.faixa('Velocidade do filme', { min: 0.02, max: 1, passo: 0.02, valor: VELOZ.troca, unidade: '×' });
  const lt = p.leitura('Instante'), lp = p.leitura('Maior força em uma roda'), li = p.leitura('Inclinou até'), la = p.leitura('Fora do chão');
  let t = 0, antes = 0;
  p.inicio(() => {
    t = 0; const e = ENSAIOS[qual.valor], lado = qual.valor === 'troca' || qual.valor === 'erro'; degraus.forEach((d) => { d.visible = qual.valor === 'degraus'; });
    lp(`${br(e.pico, 0)} N`); li(`${br(lado ? e.rolagem : e.pitch, 1)}° para ${lado ? 'o lado' : 'a frente ou trás'}`); la(e.voo ? `${e.voo} ms, as duas rodas` : e.umaRoda ? `${br(e.umaRoda, 0)} ms, uma roda por vez` : 'nunca');
  });
  p.quadro((_, dt) => {
    const e = ENSAIOS[qual.valor], fim = dura(qual.valor); t += Math.max(0, dt) * ritmo.valor; if (t > fim + 1.2 * ritmo.valor) t = 0;
    const agora = Math.min(t, fim), s = linha(qual.valor, agora), dx = s.x - antes; antes = s.x;
    robo.position.set(s.x, 0, s.z); robo.rotation.set(s.rola, s.pitch, 0);
    for (const o of [p.camera.position, p.orbita.target]) o.x += dx;
    piso.position.x = Math.round(s.x * 10) / 10;
    lados.forEach((l, i) => {
      l.guia.position.set(0, l.y, -0.215 - s.L[i]); for (const o of [l.roda, l.raio]) o.position.set(0, l.y, -0.4 - s.L[i]); l.raio.rotation.y = s.x / 0.1;
      const fora = l.y * 1.55, pe = s.x + 0.12, topo = s.N[i] / 420; l.seta.mover([pe, fora, 0], [pe, fora, topo]); l.nome.texto(`${br(s.N[i], 0)} N`); l.nome.position.set(pe, fora * 1.12, topo + 0.06);
    });
    fase.texto(FASES[qual.valor === 'erro' ? 'troca' : qual.valor]?.[s.fase] ?? ''); fase.visible = qual.valor !== 'degraus'; fase.position.set(s.x, 0, 0.74); lt(`${br(e.inicio + agora, qual.valor === 'degraus' ? 1 : 2)} s`);
  });
}
