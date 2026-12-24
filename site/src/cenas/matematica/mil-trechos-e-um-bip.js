import { br } from '../palco.js';

export const descricao = 'Mil trechos de corredor desenhados como mil quadradinhos. Quando o sensor apita, os trechos com bip saem do piso e formam duas pilhas: a dos avisos certos e a dos alarmes falsos.';
export const dica = 'Um bip caiu na sua mão: ele veio de qual pilha? Baixe os obstáculos para 2% e veja a pilha laranja engolir a turquesa, com o mesmo sensor.';
export const opcoes = { camera: [0.1, -5.5, 4.2], alvo: [0.08, -0.1, 0.2] };

const N = 1000, COLUNAS = 40, LADO = 0.095, BASE = 6; // peças por lado das pilhas

export default function (p) {
  const { THREE, COR } = p;
  // Ordem embaralhada fixa: os primeiros da lista são os trechos com obstáculo.
  let s = 7; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ordem = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i; i--) { const j = Math.floor(sorte() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }

  const pecas = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(LADO * 0.88, LADO * 0.88, LADO * 0.7), p.material(0xffffff), N));
  pecas.frustumCulled = false;
  const caixas = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(LADO * 0.5, LADO * 0.5, LADO * 0.8), p.material(COR.amarelo), N));
  caixas.frustumCulled = false;
  const certo = p.rotulo('', [0, 0, 0], COR.turquesa), falso = p.rotulo('', [0, 0, 0], COR.laranja);
  p.rotulo('1.000 trechos do corredor', [-0.9, -1.45, 0]);

  let k = 0, feito;
  const mudou = { passo: 1, unidade: '%', aoMudar: () => { feito = -1; } };
  const base = p.faixa('Trechos com obstáculo', { min: 1, max: 50, valor: 10, ...mudou });
  const acerto = p.faixa('Apita quando há obstáculo', { min: 50, max: 100, valor: 90, ...mudou });
  const alarme = p.faixa('Apita à toa', { min: 0, max: 30, valor: 5, ...mudou });
  const lerC = p.leitura('Bips verdadeiros'), lerF = p.leitura('Bips falsos'), lerP = p.leitura('Apitou: chance de haver algo');
  p.inicio(() => { k = 0; feito = -1; });

  const M = new THREE.Matrix4(), cor = new THREE.Color();
  const noPiso = (i) => [-2.85 + (i % COLUNAS) * LADO, -1.2 + Math.floor(i / COLUNAS) * LADO, 0.04];
  const naPilha = (x, j) => [x + (j % BASE) * LADO, -0.25 + (Math.floor(j / BASE) % BASE) * LADO, 0.04 + Math.floor(j / BASE ** 2) * LADO * 0.8];
  p.quadro((_, dt) => {
    k = Math.min(1, k + dt / 2.2);
    if (k === feito) return;
    feito = k;
    const suave = k * k * (3 - 2 * k), com = Math.round(base.valor * 10);
    const vp = Math.round((com * acerto.valor) / 100), fp = Math.round(((N - com) * alarme.valor) / 100);
    for (let j = 0; j < N; j++) {
      const temAlgo = j < com, bip = temAlgo ? j < vp : j - com < fp, a = noPiso(ordem[j]);
      const b = bip ? naPilha(temAlgo ? 1.35 : 2.6, temAlgo ? j : j - com) : a;
      const q = a.map((v, i) => v + (b[i] - v) * suave); if (bip) q[2] += Math.sin(Math.PI * suave) * 0.8;
      pecas.setMatrixAt(j, M.makeTranslation(...q));
      pecas.setColorAt(j, cor.setHex(bip ? (temAlgo ? COR.turquesa : COR.laranja) : COR.risco));
      // A caixinha acompanha o trecho enquanto ele voa e some dentro da pilha.
      if (temAlgo) caixas.setMatrixAt(j, M.makeTranslation(q[0], q[1], q[2] + (bip ? LADO * 0.6 * (1 - suave) : LADO * 0.6)));
    }
    caixas.count = com;
    for (const m of [pecas, caixas]) m.instanceMatrix.needsUpdate = true;
    pecas.instanceColor.needsUpdate = true;
    const alto = (n) => Math.ceil(n / BASE ** 2) * LADO * 0.8 + 0.2;
    certo.position.set(1.6, 0, alto(vp)); falso.position.set(2.85, 0, alto(fp)); certo.texto(`${vp} certos`); falso.texto(`${fp} falsos`);
    certo.visible = falso.visible = k === 1;
    lerC(String(vp)); lerF(String(fp)); lerP(vp + fp ? `${br((100 * vp) / (vp + fp), 0)}%` : 'sem bip');
  });
}
