import { br, limitar } from '../palco.js';
import { carregarR180 } from './cad.js';
import { perna } from './r180-quatro-barras.js';

export const descricao = 'O R180 visto por trás em um piso inclinado para o lado. Uma perna encolhe e a outra estica para o corpo ficar reto. Quando o curso das pernas acaba, o corpo começa a tombar junto com o piso.';
export const dica = 'Aumente a inclinação até passar de 6,2°. Depois volte para 5° e mude a altura: no alto ou agachado, sobra menos curso para nivelar.';
export const opcoes = { camera: [-0.56, -0.05, 0.2], alvo: [0, 0, 0.085], proporcao: 1.35 };

const BITOLA = 0.121, RAIO = 0.03, G = Math.PI / 180, comprimento = (q) => -perna(q).E[1];
export const CURTA = comprimento(12.8 * G), LONGA = comprimento(-12 * G);
/** Ângulo do servo que dá esse comprimento de perna, por bisseção. */
const servo = (L) => { let a = -12 * G, b = 12.8 * G; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (comprimento(m) > L) a = m; else b = m; } return (a + b) / 2; };

/** Diferença entre as pernas, em m, e a inclinação que sobra no corpo, em rad. */
export function nivelar(piso, altura) {
  const folga = 2 * Math.min(altura - CURTA, LONGA - altura), diferenca = limitar(BITOLA * Math.tan(piso), -folga, folga);
  return { diferenca, corpo: piso - Math.atan(diferenca / BITOLA) };
}

export default async function (p) {
  const { COR, THREE } = p, { robo, corpo, pecas } = await carregarR180(p), tudo = p.adicionar(new THREE.Group()); tudo.add(robo);
  const chao = p.caixote(0.3, 0.34, 0.008, COR.risco);
  const prumo = p.linha([[0, 0, 0.0], [0, 0, 0.19]], COR.claro, 1.5, { tracejada: true }), eixo = p.linha([], COR.laranja, 4);
  for (const l of [prumo, eixo]) { l.material.depthTest = false; l.material.transparent = true; l.renderOrder = 6; }
  prumo.material.dashSize = 0.008; prumo.material.gapSize = 0.006;
  const nomes = ['esquerda', 'direita'].map((n, i) => p.rotulo(n, [0, (i ? -1 : 1) * 0.13, 0.05], COR.claro));
  const piso = p.faixa('Piso inclinado', { min: -10, max: 10, passo: 0.1, valor: 5, unidade: '°' }), altura = p.faixa('Altura pedida', { min: 74, max: 86, passo: 0.1, valor: 79.5, unidade: 'mm' });
  let travada = false, dif;
  const chave = p.botao('Travar as pernas', () => { travada = !travada; chave.textContent = travada ? 'Soltar as pernas' : 'Travar as pernas'; }, { destaque: true });
  const lc = p.leitura('Corpo de lado'), ld = p.leitura('Diferença entre as pernas');
  p.inicio(() => { dif = 0; });
  p.quadro((_, dt) => {
    const s = piso.valor * G, h = altura.valor / 1000, alvo = travada ? 0 : nivelar(s, h).diferenca;
    dif += (alvo - dif) * Math.min(1, dt / 0.1); if (!dt) dif = alvo; // a suavização de 0,1 s do servo
    const folga = 2 * Math.min(h - CURTA, LONGA - h); dif = limitar(dif, -folga, folga);
    const phi = s - Math.atan(dif / BITOLA);
    chao.rotation.x = s; chao.position.set(0, 0.004 * Math.sin(s), -0.004 * Math.cos(s));
    corpo.position.set(0, 0, -0.081); robo.position.set(0, 0, 0);
    for (const [l, lado] of [['left', 1], ['right', -1]]) {
      const L = h - (lado * dif) / 2, q = servo(L), { B, E, canela, biela } = perna(q);
      pecas[`arm_${l}`].rotation.y = q; pecas[`shin_${l}`].rotation.y = canela; pecas[`guide_${l}`].rotation.y = biela;
      pecas[`shin_${l}`].position.x = B[0]; pecas[`shin_${l}`].position.z = B[1] + 0.081; pecas[`wheel_${l}`].position.set(E[0], lado * 0.0605, E[1]);
      const n = nomes[lado > 0 ? 0 : 1]; n.texto(`${br(L * 1000, 1)} mm`);
    }
    tudo.rotation.x = phi; tudo.position.set(0, -RAIO * Math.sin(s) - h * Math.sin(phi), RAIO * Math.cos(s) + h * Math.cos(phi));
    eixo.pontos([[-0.05, -RAIO * Math.sin(s), RAIO], [-0.05, -RAIO * Math.sin(s) - 0.16 * Math.sin(phi), RAIO + 0.16 * Math.cos(phi)]]);
    prumo.position.set(-0.05, -RAIO * Math.sin(s), RAIO - 0.0);
    lc(`${br(Math.abs(phi) / G, 1)}°`); ld(`${br(Math.abs(dif) * 1000, 1)} mm de 13,2`);
  });
}
