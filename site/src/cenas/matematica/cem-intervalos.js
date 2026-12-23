import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';

export const descricao = 'Cem barras horizontais são intervalos de 95%, cada um feito com alguns ensaios. Uma linha marca o erro verdadeiro do robô. As barras vermelhas são as que não encostam nela.';
export const dica = 'Cada barra é um experimento inteiro. Umas 5 em cada 100 erram, e isso é o combinado. Com 3 ensaios, troque para o fator 1,96 e veja quantas mais ficam vermelhas.';
export const opcoes = { plano: true, altura: 4.6, alvo: [0, 0, 1.95] };

const VERDADE = 3, DESVIO = 0.5, LINHAS = 100;
// Fator t de 95% para 3 a 30 ensaios.
export const T95 = [4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045];

export function experimento(n, fator, s) {
  const x = Array.from({ length: n }, () => s.normal(VERDADE, DESVIO)), media = x.reduce((a, b) => a + b) / n;
  const folga = (fator * Math.sqrt(x.reduce((a, b) => a + (b - media) ** 2, 0) / (n - 1))) / Math.sqrt(n);
  return { media, folga, acertou: Math.abs(media - VERDADE) <= folga };
}

export default function (p) {
  const { COR, THREE } = p, X = (cm) => (cm - VERDADE) * 1.5, Z = (i) => 0.1 + i * 0.037, M = new THREE.Matrix4(), c = new THREE.Color();
  const feixe = (largura) => { const m = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.02, largura), new THREE.MeshBasicMaterial(), LINHAS)); m.frustumCulled = false; return m; };
  const linhas = feixe(0.018), centros = feixe(0.032);
  p.linha([[0, -0.1, 0], [0, -0.1, 3.9]], COR.amarelo, 2.5); p.rotulo('erro verdadeiro: 3 cm', [0, -0.1, 4.03], COR.amarelo);
  for (const cm of [1, 2, 3, 4, 5]) p.rotulo(`${cm} cm`, [X(cm), 0, -0.1], COR.apagado);

  let s, feitos, acertos, usaT = true, relogio;
  const n = p.faixa('Ensaios em cada intervalo', { min: 3, max: 30, passo: 1, valor: 5, aoMudar: () => p.recomecar() });
  const troca = p.botao('Usar o fator 1,96', () => { usaT = !usaT; troca.textContent = usaT ? 'Usar o fator 1,96' : 'Usar o fator t'; p.recomecar(); }, { destaque: true });
  const lf = p.leitura('Fator'), li = p.leitura('Intervalos feitos'), la = p.leitura('Acertaram');

  const fazer = (quantos) => {
    const fator = usaT ? T95[n.valor - 3] : 1.96;
    for (let k = 0; k < quantos; k++) {
      const e = experimento(n.valor, fator, s), i = feitos++ % LINHAS; acertos += e.acertou;
      const a = Math.max(-3.2, X(e.media - e.folga)), b = Math.min(3.2, X(e.media + e.folga));
      linhas.setMatrixAt(i, M.makeScale(b - a, 1, 1).setPosition((a + b) / 2, 0, Z(i))); linhas.setColorAt(i, c.setHex(e.acertou ? COR.turquesa : COR.vermelho));
      centros.setMatrixAt(i, M.makeScale(0.032, 1, 1).setPosition(X(e.media), -0.03, Z(i))); centros.setColorAt(i, c.setHex(COR.claro));
    }
    for (const m of [linhas, centros]) { m.count = Math.min(feitos, LINHAS); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    lf(br(fator, 2)); li(br(feitos, 0)); la(`${br((100 * acertos) / feitos, 1)}%`);
  };
  p.inicio(() => { s = sorteador(5); feitos = acertos = relogio = 0; fazer(20); });
  p.quadro((_, dt) => { relogio += dt * 40; const k = Math.floor(relogio); if (k > 0) { relogio -= k; fazer(k); } });
}
