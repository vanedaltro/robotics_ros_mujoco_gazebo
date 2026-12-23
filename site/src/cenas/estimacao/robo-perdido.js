import { br } from '../palco.js';
import { sorteador } from './_comum.js';
import { Filtro, INICIO, PAREDES, RAIOS, andar, laser, medir, passeio } from './_particulas.js';

export const descricao = 'Planta de uma casa vista de cima. Um robô laranja anda pelos cômodos e milhares de pontos turquesa mostram onde ele acha que pode estar. Os pontos começam espalhados e vão se juntando em volta dele.';
export const dica = 'Deixe ele se achar e aperte Sequestrar: levam o robô para outro cômodo. Sem socorro, a nuvem não volta mais. Mude o socorro e tente de novo. Depois experimente com 200 partículas.';
export const opcoes = { plano: true, altura: 7.4, alvo: [5, 0, 3], proporcao: 1.5 };

const MAX = 3000, SOCORROS = [[null, 'nenhum'], ['pitada', 'pitada'], ['tudo', 'recomeçar']];
export default function (p) {
  const { COR, THREE } = p, rota = passeio(), vazio = new Float32Array(3 * MAX);
  PAREDES.forEach(([a, b, c, d]) => p.linha([[a, 0, b], [c, 0, d]], COR.claro, 3));
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(vazio, 3));
  const nuvem = p.adicionar(new THREE.Points(geo, new THREE.PointsMaterial({ color: COR.turquesa, size: 3, sizeAttenuation: false, transparent: true, opacity: 0.7 }))); nuvem.frustumCulled = false;
  const raios = Array.from({ length: RAIOS }, () => p.linha([], COR.laranja, 1)), disco = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(0.17, 28), new THREE.MeshBasicMaterial({ color: COR.laranja, side: 2 }))); disco.rotation.x = Math.PI / 2;
  const nariz = p.linha([], COR.fundo, 4), alvo = p.linha([], COR.amarelo, 3); p.rotulo('amarelo: o palpite', [8.2, 0, -0.42], COR.amarelo); p.rotulo('laranja: a verdade', [1.7, 0, -0.42], COR.laranja);
  let filtro, verdade, k, acumulado, semente = 1, soc = 0, sorte;
  const n = p.faixa('Partículas', { min: 200, max: MAX, passo: 200, valor: MAX, aoMudar: () => p.recomecar() }), bs = p.botao('Socorro: nenhum', () => { soc = (soc + 1) % 3; bs.textContent = `Socorro: ${SOCORROS[soc][1]}`; filtro.socorro = SOCORROS[soc][0]; filtro.lenta = null; });
  p.botao('Sequestrar', () => { for (let i = 0; i < 50; i++) { verdade = andar(verdade, rota[k % rota.length]); k++; if (k % rota.length === 0) verdade = [...INICIO]; } mostrar(); p.desenhar(); }, { destaque: true });
  const le = p.leitura('Erro do palpite'), lr = p.leitura('Situação');
  function mostrar() {
    const a = geo.attributes.position; for (let i = 0; i < filtro.n; i++) a.setXYZ(i, filtro.p[3 * i], 0, filtro.p[3 * i + 1]); a.needsUpdate = true; geo.setDrawRange(0, filtro.n);
    const [x, y, t] = verdade, d = laser(x, y, t, new Float64Array(RAIOS)); raios.forEach((l, i) => { const g = t - Math.PI + (2 * Math.PI * i) / RAIOS; l.pontos([[x, 0.05, y], [x + d[i] * Math.cos(g), 0.05, y + d[i] * Math.sin(g)]]); });
    disco.position.set(x, -0.2, y); nariz.pontos([[x, -0.3, y], [x + 0.16 * Math.cos(t), -0.3, y + 0.16 * Math.sin(t)]]);
    const [u, v] = filtro.palpite(), e = Math.hypot(u - x, v - y); alvo.pontos(Array.from({ length: 33 }, (_, i) => [u + 0.3 * Math.cos((i * Math.PI) / 16), -0.25, v + 0.3 * Math.sin((i * Math.PI) / 16)])); le(e < 1 ? `${br(100 * e, 0)} cm` : `${br(e, 1)} m`); lr(e < 0.3 ? 'achou' : 'perdido');
  }
  p.inicio(() => { sorte = sorteador(semente++); filtro = new Filtro(n.valor, sorte, SOCORROS[soc][0]); verdade = [...INICIO]; k = 0; acumulado = 0; mostrar(); });
  p.quadro((_, dt) => {
    acumulado += Math.max(0, dt); if (acumulado < 0.22) return; acumulado = 0;
    if (k && k % rota.length === 0) return p.recomecar();
    const c = rota[k % rota.length]; k++; verdade = andar(verdade, c); filtro.passo(medir(verdade, c, sorte)); mostrar();
  });
}
