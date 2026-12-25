import { br, limitar } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';

export const descricao = 'Um robô de duas rodas atravessa o mapa do A* entre duas paredes. O fantasma é onde ele acha que está. O leitor engorda uma roda sem avisar o robô e liga ou desliga a posição externa.';
export const dica = 'Suba a roda esquerda para 1% e desligue a posição externa: ele diz "cheguei" a um metro da meta. Com 1,5%, nem a posição externa salva: ela corrige o lugar, não o rumo.';
export const opcoes = { camera: [3.1, -3.1, 7.3], alvo: [3.1, 1.85, 0], proporcao: 1.55 };

const RAIO = 0.08, BITOLA = 0.38, TAU = 0.07, H = 0.02, CORPO = 0.21;
const ROTA = [[1, 2], [1, 11], [12, 11], [12, 4], [16, 4], [16, 12], [20, 12]].map(([c, l]) => [0.3 * c, 0.3 * l]), META = ROTA.at(-1);
// O planejador viu as células ocupadas; a parede é essa área menos o corpo do robô, 25 cm de cada lado.
const VISTAS = [[1.65, 2.55, -0.15, 3.15], [3.75, 4.65, 1.35, 4.35]], PAREDES = [[1.9, 2.3, -0.15, 2.9], [4, 4.4, 1.6, 4.35]];
const bate = ([x, y]) => PAREDES.some(([a, b, c, d]) => Math.hypot(x - limitar(x, a, b), y - limitar(y, c, d)) < CORPO);
const anda = ([x, y, r], [e, d]) => { const v = (RAIO * (e + d)) / 2; return [x + H * v * Math.cos(r), y + H * v * Math.sin(r), r + (H * RAIO * (d - e)) / BITOLA]; };

/** A missão do capítulo. `sobra` é quanto o raio esquerdo real passa do informado (0,01 = 1%). */
export function missao(sobra, externa, captura = 0.075, semente = 5) {
  const s = sorteador(semente), passos = [];
  let real = [...ROTA[0], 0], conta = [...real], rodas = [0, 0], alvo = 1, fim = 'tempo';
  for (let k = 0; k < 3000; k++) {
    if (externa && k % 10 === 0) for (const i of [0, 1]) conta[i] += 0.3 * (real[i] + s.normal(0, 0.012) - conta[i]);
    const dx = ROTA[alvo][0] - conta[0], dy = ROTA[alvo][1] - conta[1], dist = Math.hypot(dx, dy);
    if (dist < captura) { if (++alvo === ROTA.length) { fim = 'chegou'; break; } continue; }
    let erro = Math.atan2(dy, dx) - conta[2]; erro = Math.atan2(Math.sin(erro), Math.cos(erro));
    const v = Math.min(0.6, 2 * dist) * Math.max(0, Math.cos(erro)) ** 4, giro = limitar(4 * erro, -2, 2);
    rodas = rodas.map((w, i) => w + (H / TAU) * (limitar((v + ((i ? 1 : -1) * BITOLA * giro) / 2) / RAIO, -10, 10) - w));
    real = anda(real, [rodas[0] * (1 + sobra), rodas[1]]); conta = anda(conta, rodas.map((w) => w + s.normal(0, 0.03)));
    passos.push([real, conta]);
    if (bate(real)) { fim = 'bateu'; break; }
  }
  return { passos, fim, falta: Math.hypot(real[0] - META[0], real[1] - META[1]) };
}

export default function (p) {
  const { COR, THREE } = p;
  p.piso(12, 40).position.set(3.1, 1.9, -0.004);
  VISTAS.forEach(([a, b, c, d]) => { const m = p.caixote(b - a, d - c, 0.004, COR.risco); m.material.transparent = true; m.material.opacity = 0.45; m.position.set((a + b) / 2, (c + d) / 2, 0); });
  PAREDES.forEach(([a, b, c, d]) => p.caixote(b - a, d - c, 0.22, COR.apagado).position.set((a + b) / 2, (c + d) / 2, 0.11));
  p.linha(ROTA.map(([x, y]) => [x, y, 0.006]), COR.claro, 1.5, { tracejada: true });
  const alvo = p.malha(new THREE.RingGeometry(0.06, 0.09, 40), COR.amarelo); alvo.position.set(...META, 0.01);
  p.rotulo('meta', [META[0], META[1] + 0.3, 0]); p.rotulo('largada', [ROTA[0][0], ROTA[0][1] - 0.38, 0]);
  const base = (cor, fantasma) => {
    const g = p.adicionar(new THREE.Group()), prato = p.caixote(0.3, 0.28, 0.08, cor), nariz = p.caixote(0.05, 0.12, 0.04, COR.claro), rodas = [-BITOLA / 2, BITOLA / 2].map((y) => { const r = p.roda(RAIO, 0.04, COR.risco); r.position.set(0, y, RAIO); return r; });
    prato.position.z = 0.12; nariz.position.set(0.15, 0, 0.15); g.add(prato, nariz, ...rodas);
    if (fantasma) g.traverse((o) => { if (o.isMesh) Object.assign(o.material, { transparent: true, opacity: 0.4, depthWrite: false }); });
    return g;
  };
  const real = base(COR.turquesa), conta = base(COR.laranja, true), rastroR = p.linha([], COR.turquesa, 4), rastroC = p.linha([], COR.laranja, 3), vao = p.linha([], COR.vermelho, 3), aviso = p.rotulo('', [0, 0, 0]);
  const muda = { aoMudar: () => p.recomecar() };
  const sobra = p.faixa('Roda esquerda maior', { min: 0, max: 3, passo: 0.5, valor: 0, unidade: '%', ...muda }), externa = p.escolha('Posição externa', [['sim', 'Ligada, a cada 0,2 s'], ['nao', 'Desligada']], muda), captura = p.escolha('Raio de chegada', [['0.075', '7,5 cm'], ['0.02', '2 cm']], muda);
  const lt = p.leitura('Tempo'), la = p.leitura('Ele acha que falta'), lr = p.leitura('Falta de verdade');
  let m, t = 0;
  p.inicio(() => { m = missao(sobra.valor / 100, externa.valor === 'sim', Number(captura.valor)); t = 0; });
  p.quadro((_, dt) => {
    const dura = m.passos.length * H; t += Math.max(0, dt) * 3.5; if (t > dura + 10) t = 0;
    const k = Math.min(m.passos.length - 1, Math.floor(t / H)), [r, c] = m.passos[k], acabou = t >= dura;
    [[real, rastroR, 0], [conta, rastroC, 1]].forEach(([g, rastro, i]) => { const q = m.passos[k][i]; g.position.set(q[0], q[1], 0); g.rotation.z = q[2]; rastro.pontos(Array.from({ length: 151 }, (_v, j) => { const w = m.passos[Math.floor((k * j) / 150)][i]; return [w[0], w[1], 0.01 + 0.004 * i]; })); });
    vao.pontos(Math.hypot(r[0] - c[0], r[1] - c[1]) > 0.03 ? [[r[0], r[1], 0.25], [c[0], c[1], 0.25]] : []);
    aviso.visible = acabou; aviso.texto(m.fim === 'chegou' ? '"cheguei!"' : m.fim === 'bateu' ? 'bateu na parede' : 'desistiu: 60 s'); aviso.position.set(r[0], r[1] - 0.35, 0.2);
    const falta = (q) => { const d = Math.hypot(q[0] - META[0], q[1] - META[1]); return d < 1 ? `${br(100 * d, 1)} cm` : `${br(d, 2)} m`; };
    lt(`${br(Math.min(t, dura), 1)} s`); la(falta(c)); lr(falta(r));
  });
}
