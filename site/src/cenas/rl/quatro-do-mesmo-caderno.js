import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { DT, PASSOS, avancar, caiu, recompensa } from './_pendulo.js';
import { CADERNOS, comandar } from './_cadernos.js';

export const descricao = 'Quatro pêndulos dirigidos por redes que estudaram o mesmo caderno. Embaixo, o mapa de inclinação e velocidade: os pontos cinza são os estados gravados, e as bolinhas coloridas mostram onde cada pêndulo está. O que aprendeu solto promete muito e cai.';
export const dica = 'Troque de caderno. Depois dê um empurrão e veja as bolinhas saírem da nuvem cinza, onde ninguém ensinou nada.';
export const opcoes = { plano: true, altura: 4.6, alvo: [0, 0, 0.05], proporcao: 1.25 };

const JEITOS = [['clonar', 'clonar'], ['solto', 'solto'], ['perto', 'perto'], ['iql', 'iql']], NOMES = { professor: 'professor', mediano: 'piloto mediano', mistura: 'mistura de pilotos' }, ORDEM = Object.keys(NOMES);
export default function (p) {
  const { COR, THREE } = p, CORES = [COR.claro, COR.vermelho, COR.laranja, COR.turquesa], X = (i) => (i - 1.5) * 1.02, M = ([phi, w]) => [4.2 * phi, 0, -1.05 + 0.3 * w];
  p.linha([[-2.3, 0, 0.55], [2.3, 0, 0.55]], COR.apagado, 2); p.linha([[-2.1, 0, -1.05], [2.1, 0, -1.05]], COR.risco, 2); p.linha([[0, 0, -1.95], [0, 0, -0.15]], COR.risco, 2); p.rotulo('inclinação', [1.75, 0, -1.22], COR.claro); p.rotulo('velocidade', [0.02, 0, -0.03], COR.claro);
  const geo = new THREE.BufferGeometry(), nuvem = p.adicionar(new THREE.Points(geo, new THREE.PointsMaterial({ color: COR.apagado, size: 3, sizeAttenuation: false }))); nuvem.frustumCulled = false;
  const robos = JEITOS.map(([, nome], i) => { p.rotulo(nome, [X(i), 0, 0.36], CORES[i]); return { haste: p.linha([], COR.claro, 5), massa: p.bola(0.12, CORES[i]), ponto: p.bola(0.065, CORES[i]) }; });
  let qual = 0, s = sorteador(3), x, k, resto, fora, notas; const b = p.botao('Caderno: professor', () => { qual = (qual + 1) % 3; b.textContent = `Caderno: ${NOMES[ORDEM[qual]]}`; p.recomecar(); }, { destaque: true }); p.botao('Empurrar todos', () => { x.forEach((e, i) => { if (!fora[i]) e[1] += 1.2; }); }); const lp = p.leitura('Solto promete (máximo 50)'), ln = p.leitura('Notas agora');
  p.inicio(() => { const C = CADERNOS[ORDEM[qual]], q = [s.uniforme(-0.15, 0.15), s.uniforme(-0.3, 0.3)]; x = JEITOS.map(() => [...q]); fora = [0, 0, 0, 0]; notas = [0, 0, 0, 0]; k = resto = 0; geo.setAttribute('position', new THREE.Float32BufferAttribute(C.pontos.filter((e) => Math.abs(e[0]) < 0.5 && Math.abs(e[1]) < 3).flatMap((e) => { const m = M(e); return [m[0], 0.1, m[2]]; }), 3)); lp(br(C.jeitos.solto.promete, 1)); mostrar(); });
  function mostrar() { robos.forEach((r, i) => { const [phi, w] = x[i], pe = [X(i), 0, 0.57], topo = [pe[0] + 0.85 * Math.sin(phi), 0, pe[2] + 0.85 * Math.cos(phi)]; r.haste.pontos([pe, topo]); r.massa.position.set(topo[0], -0.1, topo[2]); const m = M([Math.max(-0.5, Math.min(0.5, phi)), Math.max(-3, Math.min(3, w))]); r.ponto.position.set(m[0], -0.2 - 0.05 * i, m[2]); }); ln(notas.map((n) => br(n, 0)).join(' · ')); }
  p.quadro((_, dt) => { if (dt <= 0) return; for (resto += dt; resto >= DT; resto -= DT) { x = x.map((e, i) => { if (fora[i]) return Math.abs(e[0]) < 1.45 ? avancar(e, 0) : e; if (k >= PASSOS) return e; const a = comandar(CADERNOS[ORDEM[qual]].jeitos[JEITOS[i][0]].mapa, e), n = avancar(e, a); notas[i] += recompensa(e, a); if (caiu(n)) { fora[i] = 1; notas[i] -= 10; } return n; }); k++; } if (k > PASSOS + 75) p.recomecar(); else mostrar(); });
}
