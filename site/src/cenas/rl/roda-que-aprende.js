import { br, limitar } from '../palco.js';
import { sorteador, rms } from '../estimacao/_comum.js';

export const descricao = 'Uma tabela de barras, com 81 velocidades por 9 torques, aprende ao vivo por Q-learning. Ao lado, uma roda gira seguindo a tabela e se aproxima de 6 rad/s.';
export const dica = 'Cada barra é uma célula da tabela: mais alta, mais valor. Laranja é o torque escolhido em cada velocidade; cinza, célula nunca visitada. Na ponta esquerda há picos falsos: célula pouco visitada ainda guarda o zero do chute.';
export const opcoes = { camera: [1.5, -8.2, 5.6], alvo: [0.1, -0.1, 0.2] };

const J = 0.02, H = 0.05, TORQUES = Array.from({ length: 9 }, (_, j) => -0.8 + 0.2 * j), EPISODIOS = 3500;
const linha = (w) => limitar(Math.round((w + 10) * 4), 0, 80);
function girar(w, torque, b) { const a = Math.exp((-b * H) / J); return a * w + ((1 - a) * torque) / b; }

export class Aprendiz {
  constructor(semente = 79) {
    this.s = sorteador(semente); this.Q = Array.from({ length: 81 }, () => new Float64Array(9)); this.visto = Array.from({ length: 81 }, () => new Uint8Array(9));
    this.episodio = 0; this.retornos = [];
  }
  melhor(i) { let m = 0; for (let j = 1; j < 9; j++) if (this.Q[i][j] > this.Q[i][m]) m = j; return m; }
  /** Um episódio de 50 decisões. O fim do cronômetro não zera o futuro: a roda não morreu. */
  treinar() {
    const { s, Q } = this, epsilon = Math.max(0.04, 0.8 * (1 - this.episodio / 2500));
    let w = s.uniforme(-9, 9), total = 0;
    for (let k = 0; k < 50; k++) {
      const i = linha(w), j = s.uniforme() < epsilon ? s.inteiro(9) : this.melhor(i);
      w = girar(w, TORQUES[j], 0.06);
      const nota = -((w - 6) ** 2) - 0.05 * TORQUES[j] ** 2, n = linha(w);
      Q[i][j] += 0.12 * (nota + 0.95 * Q[n][this.melhor(n)] - Q[i][j]);
      this.visto[i][j] = 1; total += nota;
    }
    this.episodio++; this.retornos.push(total);
  }
  decidir(w) { return TORQUES[this.melhor(linha(w))]; }
  /** Prova sem exploração: 5 s a partir de −4,3 rad/s, erro medido depois de 2 s. */
  provar(b) { const e = []; for (let k = 0, w = -4.3; k < 100; k++) { if (k >= 40) e.push(w - 6); w = girar(w, this.decidir(w), b); } return rms(e); }
}

export default function (p) {
  const { COR, THREE } = p;
  const barras = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(0.065, 0.3, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 729));
  barras.frustumCulled = false;
  const X = (i) => -2.2 + i * 0.075, Y = (j) => -1.4 + j * 0.36, M = new THREE.Matrix4(), c = new THREE.Color(), frio = new THREE.Color(0x1d4a55), quente = new THREE.Color(COR.turquesa);
  for (const w of [-10, -5, 0, 5, 10]) p.rotulo(br(w, 0), [X((w + 10) * 4), -1.85, 0], COR.apagado);
  p.rotulo('velocidade da roda (rad/s)', [0.8, -2.35, 0], COR.apagado);
  p.rotulo('−0,8', [4.15, -1.4, 0], COR.apagado); p.rotulo('0,8 N·m', [4.2, 1.5, 0], COR.apagado);
  const alvo = p.linha([[X(64), -1.65, 0.01], [X(64), 1.7, 0.01]], COR.amarelo, 3); p.rotulo('meta: 6', [X(64), 1.95, 0.1], COR.amarelo);
  alvo.renderOrder = 2;

  // A roda de verdade, vista de frente, com um raio pintado.
  const roda = p.adicionar(new THREE.Group()); roda.position.set(-3.6, 0.2, 1);
  const pneu = p.malha(new THREE.TorusGeometry(0.75, 0.09, 16, 60).rotateX(Math.PI / 2), COR.azul); roda.add(pneu);
  for (let k = 0; k < 6; k++) { const r = p.caixote(0.05, 0.05, 0.72, k ? COR.apagado : COR.amarelo); r.position.set(0.36 * Math.sin((k * Math.PI) / 3), 0, 0.36 * Math.cos((k * Math.PI) / 3)); r.rotation.y = (k * Math.PI) / 3; roda.add(r); }
  const placa = p.rotulo('', [-3.6, 0.2, 2.15], COR.claro);

  let aprendiz, w, relogio, b = 0.06;
  const ritmo = p.faixa('Episódios por quadro', { min: 0, max: 20, passo: 1, valor: 6 });
  const atrito = p.botao('Pôr 25% mais atrito na roda', () => { b = b === 0.06 ? 0.075 : 0.06; atrito.textContent = b === 0.06 ? 'Pôr 25% mais atrito na roda' : 'Voltar ao atrito do treino'; w = -4.3; }, { destaque: true });
  const le = p.leitura('Episódio'), lr = p.leitura('Retorno médio (últimos 100)'), lp = p.leitura('Erro RMS na prova');

  p.inicio(() => { aprendiz = new Aprendiz(); w = -4.3; relogio = 0; });
  p.fisica(H, () => { if (++relogio % 160 === 0) w = -4.3; w = girar(w, aprendiz.decidir(w), b); });
  p.quadro((_, dt) => {
    if (dt > 0) for (let n = 0; n < ritmo.valor && aprendiz.episodio < EPISODIOS; n++) aprendiz.treinar();
    roda.rotation.y += w * dt;
    placa.texto(`${br(w, 2)} rad/s`);
    for (let i = 0; i < 81; i++) {
      const escolhido = aprendiz.melhor(i);
      for (let j = 0; j < 9; j++) {
        // O valor vai de perto de zero a −4000; a exponencial comprime isso em uma altura visível.
        const visto = aprendiz.visto[i][j], z = visto ? 0.05 + 1.5 * Math.exp(aprendiz.Q[i][j] / 90) : 0.02;
        M.makeScale(1, 1, z).setPosition(X(i), Y(j), z / 2); barras.setMatrixAt(i * 9 + j, M);
        if (!visto) c.setHex(COR.risco); else if (j === escolhido) c.setHex(COR.laranja); else c.lerpColors(frio, quente, z / 1.6);
        barras.setColorAt(i * 9 + j, c);
      }
    }
    barras.instanceMatrix.needsUpdate = barras.instanceColor.needsUpdate = true;
    le(`${aprendiz.episodio}`);
    const r = aprendiz.retornos.slice(-100);
    lr(r.length ? br(r.reduce((s, v) => s + v, 0) / r.length, 0) : '—'); lp(`${br(aprendiz.provar(b), 4)} rad/s`);
  });
}
