import { br } from '../palco.js';
import { EPISODIOS } from './_episodios-braco.js';

export const descricao = 'Um braço de cinco juntas com garra arruma três peças: copo na bandeja turquesa, caixas na laranja. Um quadro no fundo mostra a última foto da câmera do alto e as caixas que a rede encontrou.';
export const dica = 'Troque o dia: com a câmera esbarrada 1 cm, o copo escapa da garra várias vezes. Com a luz do abajur, ele põe as caixas na bandeja dos copos, esquece o copo e se dá por satisfeito.';
export const opcoes = { camera: [1.55, -1.22, 1.12], alvo: [0.2, 0.03, 0.33], proporcao: 1.45 };

const DIAS = [['certo', 'tudo certo'], ['esbarrada', 'câmera esbarrada'], ['abajur', 'luz do abajur']], N = 28, L1 = 0.3, L2 = 0.3, LADO = 0.34;
const bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
export const abrir = (nome) => { const e = EPISODIOS[nome]; return { ...e, q: Float32Array.from(new Int16Array(bytes(e.q).buffer), (v) => v / 10000), olhadas: e.olhadas.map((o) => ({ ...o, foto: bytes(o.foto) })) }; };

export default function (p) {
  const { COR, THREE } = p, dias = Object.fromEntries(DIAS.map(([n]) => [n, abrir(n)])); p.piso(2.4, 24);
  const elo = (pai, geo, cor, pos = [0, 0, 0]) => { const m = new THREE.Mesh(geo, p.material(cor)); m.position.set(...pos); pai.add(m); return m; }, no = (pai, x = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); pai.add(g); return g; };
  const tubo = (r, c) => { const g = new THREE.CapsuleGeometry(r, c, 6, 16); g.rotateZ(Math.PI / 2); return g; };
  const base = p.adicionar(new THREE.Group()); const pe = elo(base, new THREE.CylinderGeometry(0.05, 0.05, 0.2, 32), COR.apagado, [0, 0, 0.1]); pe.rotation.x = Math.PI / 2;
  const ombro = no(base, 0, 0.25), cotovelo = no(ombro, L1), punho = no(cotovelo, L2), mao = no(punho, 0.08);
  elo(ombro, tubo(0.025, L1), COR.claro, [L1 / 2, 0, 0]); elo(cotovelo, tubo(0.02, L2), COR.claro, [L2 / 2, 0, 0]); elo(punho, tubo(0.015, 0.06), COR.apagado, [0.035, 0, 0]); elo(mao, new THREE.BoxGeometry(0.02, 0.1, 0.03), COR.apagado);
  const dedos = [1, -1].map((s) => elo(mao, new THREE.BoxGeometry(0.05, 0.008, 0.018), COR.amarelo, [0.035, 0.004 * s, 0]));
  [[0.4, COR.turquesa, 'copos'], [-0.4, COR.laranja, 'caixas']].forEach(([y, cor, nome]) => { const b = p.caixote(0.26, 0.2, 0.004, cor); b.position.set(0.1, y, 0.002); p.rotulo(nome, [0.27, y, 0.02], cor); });
  const pecas = [0, 1, 1].map((c) => { const g = p.adicionar(new THREE.Group()); if (c) elo(g, new THREE.BoxGeometry(0.052, 0.032, 0.04), COR.laranja); else { elo(g, new THREE.CylinderGeometry(0.018, 0.018, 0.06, 32), COR.turquesa).rotation.x = Math.PI / 2; elo(g, new THREE.CylinderGeometry(0.012, 0.012, 0.001, 24), COR.fundo, [0, 0, 0.0302]).rotation.x = Math.PI / 2; } return g; });
  const olho = p.caixote(0.04, 0.04, 0.03, COR.claro); const campo = p.linha([], COR.amarelo, 1.5);
  // quadro com a última foto, de pé atrás do braço
  const px = new Uint8Array(4 * 4096).fill(255), tela = new THREE.DataTexture(px, 64, 64); tela.colorSpace = THREE.SRGBColorSpace; tela.magFilter = THREE.NearestFilter; p.limpezas.push(() => tela.dispose());
  const painel = p.adicionar(new THREE.Group()); painel.position.set(-0.32, 0.36, 0.56); painel.lookAt(1.35, -1.05, 0.95); painel.up.set(0, 0, 1); painel.lookAt(1.35, -1.05, 0.95);
  painel.add(new THREE.Mesh(new THREE.PlaneGeometry(LADO, LADO), new THREE.MeshBasicMaterial({ map: tela }))); const legenda = p.rotulo('última foto', [-0.32, 0.36, 0.78], COR.apagado);
  const marcas = Array.from({ length: 4 }, () => { const l = p.linha([], COR.turquesa, 3); painel.add(l); return l; });

  let dia = 0, e, vista;
  const troca = p.botao(`Dia: ${DIAS[0][1]}`, () => { dia = (dia + 1) % 3; troca.textContent = `Dia: ${DIAS[dia][1]}`; p.recomecar(); }, { destaque: true }), ritmo = p.faixa('Velocidade', { min: 1, max: 4, passo: 1, valor: 2, unidade: '×' });
  const lv = p.leitura('A rede vê'), ld = p.leitura('Diário'), lt = p.leitura('Tempo');
  let relogio = 0;
  function mostrarFoto(k) {
    vista = k; const o = e.olhadas[k]; legenda.visible = painel.visible = !!o; if (!o) return;
    for (let l = 0; l < 64; l++) for (let c = 0; c < 64; c++) { const i = 4 * ((63 - l) * 64 + c); px[i] = px[i + 1] = px[i + 2] = o.foto[64 * l + c]; } tela.needsUpdate = true;
    const X = (u) => ((u - 32) * LADO) / 64, Y = (v) => ((32 - v) * LADO) / 64;
    marcas.forEach((m, i) => { const c = o.caixas[i]; if (!c) { m.pontos([]); return; } const [t, u, v, w, h] = c; m.material.color.setHex(t ? COR.laranja : COR.turquesa); m.pontos([[u - w / 2, v - h / 2], [u + w / 2, v - h / 2], [u + w / 2, v + h / 2], [u - w / 2, v + h / 2], [u - w / 2, v - h / 2]].map(([a, b]) => [X(a), Y(b), 0.003])); });
  }
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  function pose() {
    const f = Math.min(e.passos - 1, relogio * 10), k = Math.min(e.passos - 2, Math.floor(f)), s = Math.min(1, f - k), v = (i) => e.q[N * k + i] + s * (e.q[N * (k + 1) + i] - e.q[N * k + i]);
    base.rotation.z = v(0); ombro.rotation.y = v(1); cotovelo.rotation.y = v(2); punho.rotation.y = v(3); mao.rotation.x = v(4); dedos[0].position.y = 0.004 + v(5); dedos[1].position.y = -0.004 - v(6);
    pecas.forEach((g, i) => { const o = 7 + 7 * i; g.position.set(v(o), v(o + 1), v(o + 2)); const de = (n, q) => q.set(e.q[N * n + o + 4], e.q[N * n + o + 5], e.q[N * n + o + 6], e.q[N * n + o + 3]); g.quaternion.copy(de(k, qa)).slerp(de(k + 1, qb), s); });
    const n = e.olhadas.filter((o) => o.t <= relogio).length - 1; if (n !== vista) mostrarFoto(n);
    const fim = relogio * 10 >= e.passos - 1; lv(n < 0 ? '—' : `${e.olhadas[n].caixas.length} ${e.olhadas[n].caixas.length === 1 ? 'peça' : 'peças'}`); ld(n < 0 ? 'indo olhar' : fim ? e.diario.at(-1) : n > 0 ? e.diario[n - 1] : 'primeira pega'); lt(`${br(Math.min(relogio, e.passos / 10), 0)} s`);
  }
  p.inicio(() => {
    e = dias[DIAS[dia][0]]; relogio = 0; vista = undefined; const y = dia === 1 ? 0.01 : 0, m = 0.18; olho.position.set(0.42, y, 0.8);
    campo.pontos([[0.42, y, 0.8], [0.42 - m, y - m, 0], [0.42 + m, y - m, 0], [0.42, y, 0.8], [0.42 + m, y + m, 0], [0.42 - m, y + m, 0], [0.42, y, 0.8], [0.42 - m, y + m, 0], [0.42 - m, y - m, 0]]); campo.material.transparent = true; campo.material.opacity = 0.35;
    pose();
  });
  p.quadro((_, dt) => { if (dt > 0) { relogio += dt * ritmo.valor; pose(); } });
}
