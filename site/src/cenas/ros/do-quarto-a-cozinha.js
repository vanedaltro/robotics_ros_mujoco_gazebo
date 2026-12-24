import { br } from '../palco.js';
import { CORRIDAS } from './_dados-nav2.js';
import { desenharCasa, robo } from './_casa.js';

export const descricao = 'Gravação do Nav2 levando o robô do quarto até a cozinha. Uma linha turquesa mostra o plano, que é refeito no caminho, e pontos amarelos mostram o que o laser vê. O robô laranja é o verdadeiro e o vermelho é onde a odometria acha que ele está.';
export const dica = 'Veja o vermelho se afastar aos poucos. Troque a corrida: com a caixa, o plano faz uma curva assim que o laser a vê. Ligue as setas dos frames para ver quem corrige quem.';
export const opcoes = { plano: true, altura: 7.4, alvo: [5, 0, 3], proporcao: 1.5 };

const ler = (t) => { const b = Uint8Array.from(atob(t), (c) => c.charCodeAt(0)); return Float32Array.from(new Int16Array(b.buffer), (v) => v / 1000); };
const NOMES = [['normal', 'caminho livre'], ['caixa', 'caixa no corredor'], ['porta', 'porta fechada']], CAIXAS = { caixa: [6.6, 3.35, 0.4, 0.4], porta: [8.4, 2.3, 1, 0.2] };
export default function (p) {
  const { COR, THREE } = p, dados = Object.fromEntries(Object.entries(CORRIDAS).map(([n, d]) => [n, { q: ler(d.q), plano: d.plano.map(([t, x]) => [t, ler(x)]), laser: d.laser.map(([t, x]) => [t, ler(x)]) }]));
  desenharCasa(p); const caixa = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: COR.apagado, side: 2 }))); caixa.rotation.x = Math.PI / 2;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(180), 3)); const pontos = p.adicionar(new THREE.Points(geo, new THREE.PointsMaterial({ color: COR.amarelo, size: 5, sizeAttenuation: false }))); pontos.frustumCulled = false;
  const plano = p.linha([], COR.turquesa, 4), falso = robo(p, COR.vermelho, 0.17), real = robo(p, COR.laranja, 0.24), setas = [COR.claro, COR.vermelho].map((c) => p.seta([0, -0.4, 0], [1, -0.4, 0], c, 0.03)), nomes = ['map', 'odom', 'base'].map((s) => p.rotulo(s, [0, 0, 0], COR.claro));
  p.rotulo('laranja: a verdade', [1.7, 0, -0.45], COR.laranja); p.rotulo('vermelho: a odometria', [7.9, 0, -0.45], COR.vermelho);
  let qual = 0, frames = false, relogio = 0, d; const b = p.botao('Corrida: caminho livre', () => { qual = (qual + 1) % 3; b.textContent = `Corrida: ${NOMES[qual][1]}`; p.recomecar(); }, { destaque: true }), f = p.botao('Mostrar frames', () => { frames = !frames; f.textContent = frames ? 'Esconder frames' : 'Mostrar frames'; mostrar(); p.desenhar(); });
  const lt = p.leitura('Tempo'), lo = p.leitura('Erro da odometria'), la = p.leitura('Erro do AMCL'), ultimo = (l, t) => l.reduce((m, e) => (e[0] <= t ? e : m), l[0]);
  function mostrar() {
    const n = d.q.length / 12, t = Math.min(relogio, 0.2 * (n - 1)), k = Math.min(n - 2, Math.floor(t / 0.2)), s = t / 0.2 - k, v = Array.from({ length: 12 }, (_, i) => d.q[12 * k + i] + s * (d.q[12 * k + 12 + i] - d.q[12 * k + i]));
    real.por(v[0], v[1], v[2]); falso.por(v[3], v[4], v[5], -0.2); const pl = ultimo(d.plano, t)[1]; plano.pontos(Array.from({ length: pl.length / 2 }, (_, i) => [pl[2 * i], -0.1, pl[2 * i + 1]]));
    const [tl, r] = ultimo(d.laser, t), q = 12 * Math.min(n - 1, Math.max(0, Math.round(tl / 0.2))), [x, y, a] = d.q.slice(q, q + 3); r.forEach((m, i) => { const g = a - Math.PI + (6 * i * 2 * Math.PI) / 359; geo.attributes.position.setXYZ(i, m ? x + 0.1 * Math.cos(a) + m * Math.cos(g) : 99, -0.15, y + 0.1 * Math.sin(a) + m * Math.sin(g)); }); geo.attributes.position.needsUpdate = true;
    [...setas, ...nomes].forEach((o) => { o.visible = frames; }); if (frames) { setas[0].mover([0, -0.5, 0], [v[9], -0.5, v[10]]); setas[1].mover([v[9], -0.5, v[10]], [v[6], -0.5, v[7]]); nomes[0].position.set(0.35, -0.6, 0.25); nomes[1].position.set(v[9] - 0.5, -0.6, v[10] + 0.25); nomes[2].position.set(v[6], -0.6, v[7] + 0.4); }
    const e = (i) => `${br(100 * Math.hypot(v[i] - v[0], v[i + 1] - v[1]), 0)} cm`; lt(`${br(t, 1)} s`); lo(e(3)); la(e(6));
  }
  p.inicio(() => { d = dados[NOMES[qual][0]]; relogio = 0; const c = CAIXAS[NOMES[qual][0]]; caixa.visible = !!c; if (c) { caixa.position.set(c[0], 0.05, c[1]); caixa.scale.set(c[2], c[3], 1); } mostrar(); });
  p.quadro((_, dt) => { relogio += Math.max(0, 1.5 * dt); if (relogio > 0.2 * (d.q.length / 12) + 2.5) p.recomecar(); else mostrar(); });
}
