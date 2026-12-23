import { br, limitar } from '../palco.js';
import { carregarR180 } from './cad.js';
import { EQUILIBRIO } from './modelo.js';

export const descricao = 'Dois R180 fazem uma meia-volta de 22 centímetros de raio. O transparente segue só velocidade e rumo e termina fora do ponto; o outro também corrige a posição e chega.';
export const dica = 'O robô apagado (rastro laranja) obedece velocidade e rumo. O colorido (turquesa) também mede quanto falta para a frente e para o lado. A cena corre em velocidade dobrada.';
export const opcoes = { camera: [0.07, -0.34, 0.72], alvo: [0.07, 0.25, 0.03] };

const RAIO = 0.22, DURACAO = 8, DT = 0.004;

/** Meia-volta à esquerda com arranque e chegada suaves: x, y, rumo e velocidade desejados. */
function alvo(t) {
  const u = limitar(t / DURACAO, 0, 1), a = Math.PI * (10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5), taxa = (Math.PI * (30 * u ** 2 - 60 * u ** 3 + 30 * u ** 4)) / DURACAO;
  return [RAIO * Math.sin(a), RAIO * (1 - Math.cos(a)), a, RAIO * taxa];
}
export class Seguidor {
  constructor(usaPosicao, y = 0) { Object.assign(this, { usaPosicao, x: 0, y, rumo: 0, v: 0, giro: [0, 0] }); }
  passo(t, atraso) {
    const [xd, yd, rumoD, vd] = alvo(t), dx = xd - this.x, dy = yd - this.y, c = Math.cos(this.rumo), s = Math.sin(this.rumo);
    const ex = c * dx + s * dy, ey = -s * dx + c * dy; // falta para a frente e para a esquerda
    let pedido = vd, ref = rumoD;
    if (this.usaPosicao) {
      pedido = vd * Math.cos(rumoD - this.rumo) + 1.5 * ex;
      ref += Math.min(1, Math.abs(vd) / 0.035) * limitar(Math.atan2(ey, 0.04), -0.35, 0.35);
    }
    this.v += ((pedido - this.v) * DT) / Math.max(atraso, DT);
    const w = 8 * (ref - this.rumo);
    this.rumo += w * DT;
    this.x += this.v * Math.cos(this.rumo) * DT; this.y += this.v * Math.sin(this.rumo) * DT;
    [1, -1].forEach((lado, i) => { this.giro[i] += ((this.v + lado * 0.0605 * w) * DT) / 0.03; }); // esquerda por último
  }
  get erro() { return Math.hypot(this.x, this.y - 2 * RAIO); }
}

export default async function (p) {
  const { COR, THREE } = p;
  p.piso(2, 40).position.set(0.1, 0.2, -0.001);
  p.linha(Array.from({ length: 61 }, (_, i) => { const [x, y] = alvo((i * DURACAO) / 60); return [x, y, 0.001]; }), COR.claro, 2, { tracejada: false });
  const chegada = p.adicionar(new THREE.Mesh(new THREE.RingGeometry(0.018, 0.024, 40), new THREE.MeshBasicMaterial({ color: COR.claro, side: THREE.DoubleSide })));
  chegada.position.set(0, 2 * RAIO, 0.002);
  p.rotulo('chegada', [-0.09, 2 * RAIO, 0.01], COR.claro);
  const cads = [await carregarR180(p), await carregarR180(p)];
  cads[0].robo.traverse((o) => { if (o.isMesh) Object.assign(o.material, { transparent: true, opacity: 0.28, depthWrite: false }); });
  cads.forEach((c) => { c.corpo.rotation.y = EQUILIBRIO; });
  const rastros = [p.linha([], COR.laranja, 4), p.linha([], COR.turquesa, 4)];

  let robos, historias, t;
  const atraso = p.faixa('A velocidade demora', { min: 0, max: 0.6, passo: 0.05, valor: 0.2, unidade: 's', aoMudar: () => p.recomecar() });
  const fora = p.faixa('Largar fora do caminho', { min: -5, max: 5, passo: 0.5, valor: 0, unidade: 'cm', aoMudar: () => p.recomecar() });
  const sem = p.leitura('Sem corrigir a posição'), com = p.leitura('Corrigindo a posição'), rumo = p.leitura('Rumo dos dois');

  p.inicio(() => { t = 0; robos = [new Seguidor(false, fora.valor / 100), new Seguidor(true, fora.valor / 100)]; historias = [[], []]; });
  p.fisica(DT / 2, () => {
    if (t >= DURACAO + 6) return;
    robos.forEach((r) => r.passo(t, atraso.valor));
    if (Math.round(t / DT) % 20 === 0) robos.forEach((r, i) => historias[i].push([r.x, r.y, 0.002 + 0.001 * i]));
    t += DT;
  });
  p.quadro(() => {
    robos.forEach((r, i) => {
      cads[i].robo.position.set(r.x, r.y, 0); cads[i].robo.rotation.z = r.rumo;
      cads[i].rodas.forEach((roda, k) => { roda.rotation.y = r.giro[k]; });
      rastros[i].pontos(historias[i]);
    });
    sem(`${br(robos[0].erro * 1000, 1)} mm`); com(`${br(robos[1].erro * 1000, 1)} mm`);
    rumo(robos.map((r) => `${br((r.rumo * 180) / Math.PI, 0)}°`).join(' e '));
  });
}
