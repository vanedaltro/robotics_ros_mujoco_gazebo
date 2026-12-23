import { br } from '../palco.js';
import { ENCAIXE } from './_dados-toque.js';
import { abrir, bracoDeLado, em, ponta } from './_braco-de-lado.js';

export const descricao = 'De perto, um pino de 20 mm desce em direção a um furo com meio milímetro de folga de cada lado. O robô errou o lugar do furo, e o leitor escolhe quanto. Uma seta mostra a força.';
export const dica = 'Comece com 4 mm de erro: duro e mole entram, mas compare a maior força. Depois ponha 8 mm e troque para o modo que procura.';
export const opcoes = { plano: true, altura: 0.115, alvo: [0.42, 0, 0.006], proporcao: 1.35 };

const MODOS = ['duro', 'mole', 'mole, procurando'], ERROS = [0, 1, 2, 3, 4, 5, 6, 7, 8], FURO = 0.42, B = 0.0105, C = 0.003;
export default function (p) {
  const { COR, THREE } = p, dados = Object.fromEntries(MODOS.map((m) => [m, Object.fromEntries(ERROS.map((e) => { const d = ENCAIXE[m][e]; return [e, { ...d, q: abrir(d.q) }]; }))]));
  const pino = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.02), p.material(COR.turquesa)); pino.position.x = 0.115; const pose = bracoDeLado(p, pino);
  for (const s of [-1, 1]) { const f = new THREE.Shape(); [[B, -0.03], [B, -C], [B + C, 0], [0.12, 0], [0.12, -0.05], [0, -0.05], [0, -0.03]].forEach(([x, z], i) => (i ? f.lineTo(s * x, z) : f.moveTo(s * x, z))); const m = p.adicionar(new THREE.Mesh(new THREE.ShapeGeometry(f), new THREE.MeshBasicMaterial({ color: COR.apagado, side: 2 }))); m.rotation.x = Math.PI / 2; m.position.set(FURO, 0, 0); }
  const alvo = p.linha([], COR.laranja, 2, { tracejada: true }), ra = p.rotulo('onde ele acha que é o furo', [0, 0, 0], COR.laranja), seta = p.seta([0, -0.1, 0], [0, -0.1, 0.02], COR.vermelho, 0.0016), rf = p.rotulo('', [0, 0, 0], COR.claro);
  alvo.material.dashSize = 0.004; alvo.material.gapSize = 0.003; let modo = 0, relogio = 0, d; const troca = p.botao('Braço: duro', () => { modo = (modo + 1) % 3; troca.textContent = `Braço: ${MODOS[modo]}`; p.recomecar(); }, { destaque: true }), erro = p.faixa('Erro no lugar do furo', { min: 0, max: 8, passo: 1, valor: 4, unidade: ' mm', aoMudar: () => p.recomecar() });
  const lf = p.leitura('Maior força'), lr = p.leitura('Resultado');
  function mostrar(t) {
    const v = em(d.q, t), [x, z] = ponta(v), f = v[4]; pose(v); const h = Math.min(0.045, f * 0.0009 + 0.006); seta.visible = rf.visible = f > 0.5; if (f > 0.5) { seta.mover([x + 0.022, -0.1, Math.max(z, 0.001)], [x + 0.022, -0.1, Math.max(z, 0.001) + h]); rf.texto(`${br(f, 0)} N`); rf.position.set(x + 0.032, -0.1, Math.max(z, 0) + h); }
    lr(t < 4.9 ? `${br(t, 1)} s` : !d.entrou ? 'ficou de fora' : d.pico > 50 ? 'entrou na marra' : 'entrou');
  }
  p.inicio(() => { const e = erro.valor; d = dados[MODOS[modo]][e]; relogio = 0; const x = FURO + e / 1000; alvo.pontos([[x, -0.1, -0.045], [x, -0.1, 0.03]]); ra.position.set(x + 0.012, -0.1, -0.041); lf(`${d.pico} N`); mostrar(0); });
  p.quadro((_, dt) => { relogio += Math.max(0, dt); if (relogio > 6.4) p.recomecar(); else mostrar(Math.min(4.95, relogio)); });
}
