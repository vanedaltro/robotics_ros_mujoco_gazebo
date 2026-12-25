import { br } from '../palco.js';
import { sorteador, graus, rad } from '../estimacao/_comum.js';

export const descricao = 'Um robô faz meia-volta enquanto uma roda perde pulsos por um segundo. Três rastros mostram onde ele está, onde só as rodas dizem que ele está e onde a fusão com o giroscópio diz.';
export const dica = 'Zere os pulsos perdidos: as rodas sozinhas ficam ótimas. Volte a falha e troque o voto para "média sem portão" para ver quanto vale poder calar uma testemunha.';
export const opcoes = { camera: [0.03, -0.3, 0.82], alvo: [0.03, 0.21, 0] };

const R = 0.03, BITOLA = 0.121, DT = 0.004, PULSO = (2 * Math.PI) / 617.354, RAIO = 0.22, T = 9, PASSOS = Math.round(T / DT);
const rumoEm = (t) => { const u = Math.min(1, Math.max(0, (t - 1) / 7)); return Math.PI * (10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5); };

/** O ensaio do capítulo. `voto`: portao (média, mas cala a roda suspeita), media ou giro. */
export function ensaio({ perda = 0.25, vies = 0, voto = 'portao', semente = 42 } = {}) {
  const s = sorteador(semente), avanco = [], rodas = [], giro = []; let ce = 0, cd = 0, perdidas = 0, bruto = 0, tirado = 0;
  for (let k = 0; k < PASSOS; k++) {
    const t = k * DT, a = rumoEm(t), e = Math.round((RAIO * a - (a * BITOLA) / 2) / R / PULSO), d = Math.round((RAIO * a + (a * BITOLA) / 2) / R / PULSO);
    if (t >= 4 && t < 5) perdidas += d - bruto;
    bruto = d;
    const novo = Math.round(perda * perdidas), de = R * PULSO * (e - ce), dd = R * PULSO * (d - cd - (novo - tirado));
    ce = e; cd = d; tirado = novo;
    avanco.push((de + dd) / 2); rodas.push((dd - de) / BITOLA);
    giro.push((rumoEm(t + DT / 2) - rumoEm(t - DT / 2)) + (rad(vies) + s.normal(0, rad(0.1))) * DT);
  }
  // Janelas de 0,1 s: 25 leituras de cada testemunha.
  const limite = (3 * R * PULSO) / BITOLA + rad(0.35) * 0.1, fusao = [], calada = []; let caladas = 0;
  for (let j = 0; j < PASSOS; j += 25) {
    const soma = (l) => l.slice(j, j + 25).reduce((x, y) => x + y, 0), suspeita = Math.abs(soma(rodas) - soma(giro)) > limite;
    if (suspeita) caladas++;
    for (let k = j; k < Math.min(PASSOS, j + 25); k++) { calada.push(suspeita && voto === 'portao'); fusao.push(voto === 'giro' || (suspeita && voto === 'portao') ? giro[k] : 0.85 * rodas[k] + 0.15 * giro[k]); }
  }
  const integrar = (deltas) => { let x = 0, y = 0, a = 0; return deltas.map((d, k) => { x += avanco[k] * Math.cos(a + d / 2); y += avanco[k] * Math.sin(a + d / 2); a += d; return [x, y, a]; }); };
  const certo = Array.from({ length: PASSOS }, (_, k) => { const a = rumoEm(k * DT); return [RAIO * Math.sin(a), RAIO * (1 - Math.cos(a)), a]; });
  const caminhos = [certo, integrar(rodas), integrar(fusao)];
  const erros = caminhos.slice(1).map((c) => { const f = c.at(-1); return { lugar: Math.hypot(f[0], f[1] - 2 * RAIO), rumo: graus(f[2]) - 180 }; });
  return { caminhos, calada, caladas, erros };
}

export default function (p) {
  const { COR, THREE } = p, CORES = [COR.claro, COR.vermelho, COR.turquesa];
  p.piso(1.6, 32).position.set(0, 0.2, -0.002);
  const robos = CORES.map((cor, i) => {
    const g = p.adicionar(new THREE.Group()), corpo = p.caixote(0.05, 0.085, 0.05, cor), nariz = p.caixote(0.012, 0.03, 0.02, COR.laranja), rodas = [0.0605, -0.0605].map((y) => { const r = p.roda(0.03, 0.012, COR.risco); r.position.set(0, y, 0.03); return r; });
    corpo.position.z = 0.05; nariz.position.set(0.03, 0, 0.06); g.add(corpo, nariz, ...rodas); g.rodas = rodas;
    if (i) g.traverse((o) => { if (o.isMesh) Object.assign(o.material, { transparent: true, opacity: 0.45, depthWrite: false }); });
    return g;
  });
  const rastros = CORES.map((cor) => p.linha([], cor, 4)), aviso = p.rotulo('', [0, 0, 0.13], COR.vermelho);
  p.rotulo('chegada', [-0.1, 2 * RAIO, 0]); p.linha([[0, 2 * RAIO - 0.05, 0], [0, 2 * RAIO + 0.05, 0]], COR.laranja, 3);

  const muda = { aoMudar: () => p.recomecar() };
  const perda = p.faixa('Pulsos que a roda direita perde', { min: 0, max: 50, passo: 5, valor: 25, unidade: '%', ...muda });
  const voto = p.escolha('Quem decide o rumo', [['portao', 'Média, mas cala a roda suspeita'], ['media', 'Média sem portão'], ['giro', 'Só o giroscópio']], muda);
  const vies = p.faixa('Viés que sobrou no giroscópio', { min: -2, max: 2, passo: 0.1, valor: 0, unidade: '°/s', casas: 1, ...muda });
  const lr = p.leitura('Só rodas (vermelho)'), lf = p.leitura('Fusão (turquesa)'), lj = p.leitura('Janelas de 0,1 s caladas');
  let e, t;
  p.inicio(() => { t = 0.8; e = ensaio({ perda: perda.valor / 100, vies: vies.valor, voto: voto.valor }); const texto = ({ lugar, rumo }) => `${br(1000 * lugar, 0)} mm e ${br(rumo, 1)}°`; lr(texto(e.erros[0])); lf(texto(e.erros[1])); lj(voto.valor === 'portao' ? `${e.caladas}` : 'ninguém é calado'); });
  p.quadro((_, dt) => {
    t += Math.max(0, dt); if (t > T + 2) t = 0.8;
    const k = Math.min(PASSOS - 1, Math.floor(t / DT)), falha = t >= 4 && t < 5 && perda.valor > 0;
    robos.forEach((g, i) => {
      const [x, y, a] = e.caminhos[i][k]; g.position.set(x, y, i * 0.001); g.rotation.z = a;
      rastros[i].pontos(e.caminhos[i].slice(0, k + 1).filter((_v, j) => j % 15 === 0 || j === k).map(([u, v]) => [u, v, 0.002 + 0.001 * i]));
    });
    robos[0].rodas[1].material.color.setHex(falha ? COR.vermelho : COR.risco);
    aviso.texto(falha ? (e.calada[k] ? 'roda calada' : 'roda mentindo') : ''); aviso.position.set(robos[0].position.x + 0.1, robos[0].position.y - 0.06, 0.1);
  });
}
